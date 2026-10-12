import os
import csv
import logging
from typing import Dict, List, Set, Tuple, Optional
from backend.models.disease import DiseaseRecord, PhenotypeAssociation, GeneAssociation, FrequencyCategory
from backend.phenotype.hpo_loader import HPOLoader

logger = logging.getLogger("clinexa.orphanet_loader")


class OrphanetLoader:
    def __init__(self, orphanet_dir: str = "datasets/Orphanet/archive-2", hpoa_path: str = "datasets/HPO/phenotype.hpoa"):
        self.orphanet_dir = orphanet_dir
        self.hpoa_path = hpoa_path
        self.hpo_loader = HPOLoader.get_instance()

        self.diseases_by_id: Dict[str, DiseaseRecord] = {}
        self.diseases_by_orpha: Dict[int, DiseaseRecord] = {}
        self.diseases_by_omim: Dict[str, DiseaseRecord] = {}

        # Data validation counters
        self.total_diseases_loaded = 0
        self.total_phenotype_associations = 0
        self.valid_hpo_mappings = 0
        self.invalid_hpo_mappings = 0
        self.rejected_records = 0
        self.duplicate_records = 0

    def parse_frequency(self, freq_str: str) -> Tuple[FrequencyCategory, Optional[float]]:
        if not freq_str:
            return FrequencyCategory.UNKNOWN, None

        freq_upper = freq_str.strip().upper()

        # Check HPO frequency term codes
        if freq_upper == "HP:0040280" or "OBLIGATE" in freq_upper or freq_upper == "100%":
            return FrequencyCategory.OBLIGATE, 100.0
        elif freq_upper == "HP:0040281" or "VERY FREQUENT" in freq_upper:
            return FrequencyCategory.VERY_FREQUENT, 89.5
        elif freq_upper == "HP:0040282" or "FREQUENT" in freq_upper:
            return FrequencyCategory.FREQUENT, 54.5
        elif freq_upper == "HP:0040283" or "OCCASIONAL" in freq_upper:
            return FrequencyCategory.OCCASIONAL, 17.0
        elif freq_upper == "HP:0040284" or "VERY RARE" in freq_upper:
            return FrequencyCategory.VERY_RARE, 2.5

        # Check percentage string
        if "%" in freq_str:
            try:
                val = float(freq_str.replace("%", "").strip())
                if val >= 80:
                    return FrequencyCategory.VERY_FREQUENT, val
                elif val >= 30:
                    return FrequencyCategory.FREQUENT, val
                elif val >= 5:
                    return FrequencyCategory.OCCASIONAL, val
                else:
                    return FrequencyCategory.VERY_RARE, val
            except ValueError:
                pass

        # Check fraction string e.g. "1/2" or "3/4"
        if "/" in freq_str:
            try:
                parts = freq_str.split("/")
                num = float(parts[0].strip())
                den = float(parts[1].strip())
                if den > 0:
                    pct = (num / den) * 100.0
                    return FrequencyCategory.FREQUENT, round(pct, 1)
            except (ValueError, ZeroDivisionError):
                pass

        return FrequencyCategory.UNKNOWN, None

    def load_all(self) -> Dict[str, DiseaseRecord]:
        logger.info("Starting Orphanet dataset ingestion...")
        self._load_disease_info()
        self._load_disease_natural_history()
        self._load_disease_prevalence()
        self._load_disease_genes()
        self._load_hpo_annotations()
        logger.info(f"Orphanet ingestion complete. Ingested {len(self.diseases_by_id)} unique disease entities with {self.total_phenotype_associations} phenotype associations.")
        return self.diseases_by_id

    def _load_disease_info(self):
        info_file = os.path.join(self.orphanet_dir, "rare_diseases_info.csv")
        if not os.path.exists(info_file):
            logger.warning(f"Info file not found at {info_file}")
            return

        with open(info_file, "r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                orpha_raw = row.get("OrphaCode", "").strip()
                name = row.get("Name", "").strip()

                if not orpha_raw or not name:
                    self.rejected_records += 1
                    continue

                try:
                    orpha_code = int(orpha_raw)
                except ValueError:
                    self.rejected_records += 1
                    continue

                disease_id = f"ORPHA:{orpha_code}"
                if disease_id in self.diseases_by_id:
                    self.duplicate_records += 1
                    continue

                omim_id = row.get("OMIM", "").strip()
                if omim_id:
                    omim_id = f"OMIM:{omim_id}"

                mondo_id = row.get("MONDO", "").strip()
                if mondo_id and not mondo_id.startswith("MONDO:"):
                    mondo_id = f"MONDO:{mondo_id}"

                gard_id = row.get("GARD", "").strip()
                if gard_id and not gard_id.startswith("GARD:"):
                    gard_id = f"GARD:{gard_id}"

                disease = DiseaseRecord(
                    disease_id=disease_id,
                    orpha_code=orpha_code,
                    omim_id=omim_id if omim_id else None,
                    mondo_id=mondo_id if mondo_id else None,
                    gard_id=gard_id if gard_id else None,
                    name=name,
                    disorder_type=row.get("DisorderType", "").strip() or None,
                    disorder_group=row.get("DisorderGroup", "").strip() or None,
                    icd10=row.get("ICD-10", "").strip() or None,
                    icd11=row.get("ICD-11", "").strip() or None
                )

                self.diseases_by_id[disease_id] = disease
                self.diseases_by_orpha[orpha_code] = disease
                if omim_id:
                    self.diseases_by_omim[omim_id] = disease

    def _load_disease_natural_history(self):
        complete_file = os.path.join(self.orphanet_dir, "rare_diseases_complete.csv")
        if not os.path.exists(complete_file):
            return

        with open(complete_file, "r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                orpha_raw = row.get("OrphaCode", "").strip()
                if not orpha_raw:
                    continue
                try:
                    orpha_code = int(orpha_raw)
                except ValueError:
                    continue

                disease = self.diseases_by_orpha.get(orpha_code)
                if disease:
                    onset = row.get("AgeOfOnset", "").strip()
                    inheritance = row.get("TypeOfInheritance", "").strip()
                    if onset and not disease.age_of_onset:
                        disease.age_of_onset = onset
                    if inheritance and not disease.inheritance:
                        disease.inheritance = inheritance

    def _load_disease_prevalence(self):
        prev_file = os.path.join(self.orphanet_dir, "rare_diseases_prevalence.csv")
        if not os.path.exists(prev_file):
            return

        with open(prev_file, "r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                orpha_raw = row.get("OrphaCode", "").strip()
                if not orpha_raw:
                    continue
                try:
                    orpha_code = int(orpha_raw)
                except ValueError:
                    continue

                disease = self.diseases_by_orpha.get(orpha_code)
                if disease and not disease.prevalence:
                    p_class = row.get("PrevalenceClass", "").strip()
                    p_qual = row.get("PrevalenceQualification", "").strip()
                    if p_class:
                        disease.prevalence = f"{p_class} ({p_qual})" if p_qual else p_class

    def _load_disease_genes(self):
        genes_file = os.path.join(self.orphanet_dir, "rare_diseases_genes.csv")
        if not os.path.exists(genes_file):
            return

        with open(genes_file, "r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                orpha_raw = row.get("OrphaCode", "").strip()
                symbol = row.get("GeneSymbol", "").strip()
                if not orpha_raw or not symbol:
                    continue
                try:
                    orpha_code = int(orpha_raw)
                except ValueError:
                    continue

                disease = self.diseases_by_orpha.get(orpha_code)
                if disease:
                    gene_assoc = GeneAssociation(
                        gene_symbol=symbol,
                        gene_name=row.get("GeneName", "").strip() or None,
                        association_type=row.get("AssociationType", "").strip() or None
                    )
                    disease.genes.append(gene_assoc)

    def _load_hpo_annotations(self):
        if not os.path.exists(self.hpoa_path):
            logger.warning(f"phenotype.hpoa file not found at {self.hpoa_path}")
            return

        with open(self.hpoa_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("#") or line.startswith("database_id"):
                    continue

                parts = line.strip().split("\t")
                if len(parts) < 4:
                    continue

                db_id = parts[0].strip()       # e.g., 'ORPHA:586' or 'OMIM:619340'
                hpo_id = parts[3].strip()      # e.g., 'HP:0003401'
                qualifier = parts[2].strip()   # e.g., 'NOT'
                reference = parts[4].strip() if len(parts) > 4 else ""
                evidence = parts[5].strip() if len(parts) > 5 else ""
                onset = parts[6].strip() if len(parts) > 6 else ""
                freq_raw = parts[7].strip() if len(parts) > 7 else ""
                aspect = parts[10].strip() if len(parts) > 10 else ""

                # Look up target disease entity
                disease = self.diseases_by_id.get(db_id)
                if not disease and db_id in self.diseases_by_omim:
                    disease = self.diseases_by_omim[db_id]

                if not disease:
                    continue

                # Cross-reference HPO validation
                hpo_term = self.hpo_loader.get_term(hpo_id)
                if not hpo_term:
                    self.invalid_hpo_mappings += 1
                    continue

                self.valid_hpo_mappings += 1
                freq_cat, freq_pct = self.parse_frequency(freq_raw)
                assertion = "ABSENT" if qualifier == "NOT" else "PRESENT"

                assoc = PhenotypeAssociation(
                    hpo_id=hpo_term.hpo_id,
                    hpo_name=hpo_term.name,
                    assertion=assertion,
                    frequency_text=freq_raw if freq_raw else None,
                    frequency_percentage=freq_pct,
                    frequency_category=freq_cat,
                    onset=onset if onset else None,
                    evidence=evidence if evidence else None,
                    aspect=aspect if aspect else None
                )

                disease.phenotypes.append(assoc)
                self.total_phenotype_associations += 1
