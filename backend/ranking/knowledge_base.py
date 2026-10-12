import os
import sqlite3
import pickle
import logging
from typing import Dict, List, Set, Optional, Tuple
from backend.models.disease import DiseaseRecord, PhenotypeAssociation, GeneAssociation
from backend.phenotype.orphanet_loader import OrphanetLoader

logger = logging.getLogger("clinexa.knowledge_base")


class DiseaseKnowledgeBase:
    _instance: Optional['DiseaseKnowledgeBase'] = None

    def __init__(self, db_dir: str = "data/processed"):
        self.db_dir = db_dir
        self.sqlite_path = os.path.join(db_dir, "clinexa_kb.sqlite")
        self.cache_path = os.path.join(db_dir, "kb_cache.pkl")

        self.diseases: Dict[str, DiseaseRecord] = {}
        self.hpo_to_diseases: Dict[str, List[str]] = {}  # hpo_id -> list of disease_ids
        self.name_index: Dict[str, str] = {}             # lowercase_name -> disease_id
        self.loader: Optional[OrphanetLoader] = None
        self.is_loaded = False

    @classmethod
    def get_instance(cls, db_dir: str = "data/processed") -> 'DiseaseKnowledgeBase':
        if cls._instance is None:
            cls._instance = DiseaseKnowledgeBase(db_dir=db_dir)
            cls._instance.load()
        return cls._instance

    def load(self, force_reload: bool = False):
        if self.is_loaded and not force_reload:
            return

        os.makedirs(self.db_dir, exist_ok=True)

        if not force_reload and os.path.exists(self.cache_path):
            try:
                logger.info(f"Loading Disease Knowledge Base from cache: {self.cache_path}")
                with open(self.cache_path, "rb") as f:
                    cache_data = pickle.load(f)
                    self.diseases = cache_data["diseases"]
                    self.hpo_to_diseases = cache_data["hpo_to_diseases"]
                    self.name_index = cache_data["name_index"]
                self.is_loaded = True
                logger.info(f"Loaded {len(self.diseases)} diseases from cache.")
                return
            except Exception as e:
                logger.warning(f"Failed to load KB cache ({e}). Ingesting from raw data...")

        self.loader = OrphanetLoader()
        self.diseases = self.loader.load_all()
        self._build_indexes()
        self._save_cache()
        self._persist_sqlite()
        self.is_loaded = True

    def _build_indexes(self):
        self.hpo_to_diseases.clear()
        self.name_index.clear()

        for disease_id, disease in self.diseases.items():
            self.name_index[disease.name.strip().lower()] = disease_id

            for pheno in disease.phenotypes:
                if pheno.hpo_id not in self.hpo_to_diseases:
                    self.hpo_to_diseases[pheno.hpo_id] = []
                if disease_id not in self.hpo_to_diseases[pheno.hpo_id]:
                    self.hpo_to_diseases[pheno.hpo_id].append(disease_id)

    def _save_cache(self):
        try:
            with open(self.cache_path, "wb") as f:
                pickle.dump({
                    "diseases": self.diseases,
                    "hpo_to_diseases": self.hpo_to_diseases,
                    "name_index": self.name_index
                }, f)
            logger.info(f"Saved KB cache to {self.cache_path}")
        except Exception as e:
            logger.warning(f"Could not save KB cache: {e}")

    def _persist_sqlite(self):
        try:
            conn = sqlite3.connect(self.sqlite_path)
            cursor = conn.cursor()

            cursor.execute("DROP TABLE IF EXISTS diseases")
            cursor.execute("DROP TABLE IF EXISTS disease_phenotypes")
            cursor.execute("DROP TABLE IF EXISTS disease_genes")

            cursor.execute("""
                CREATE TABLE diseases (
                    disease_id TEXT PRIMARY KEY,
                    orpha_code INTEGER,
                    omim_id TEXT,
                    mondo_id TEXT,
                    gard_id TEXT,
                    name TEXT NOT NULL,
                    disorder_type TEXT,
                    disorder_group TEXT,
                    icd10 TEXT,
                    icd11 TEXT,
                    age_of_onset TEXT,
                    inheritance TEXT,
                    prevalence TEXT
                )
            """)

            cursor.execute("""
                CREATE TABLE disease_phenotypes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    disease_id TEXT NOT NULL,
                    hpo_id TEXT NOT NULL,
                    hpo_name TEXT,
                    assertion TEXT,
                    frequency_text TEXT,
                    frequency_percentage REAL,
                    frequency_category TEXT,
                    onset TEXT,
                    evidence TEXT,
                    FOREIGN KEY (disease_id) REFERENCES diseases(disease_id)
                )
            """)

            cursor.execute("""
                CREATE TABLE disease_genes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    disease_id TEXT NOT NULL,
                    gene_symbol TEXT NOT NULL,
                    gene_name TEXT,
                    association_type TEXT,
                    FOREIGN KEY (disease_id) REFERENCES diseases(disease_id)
                )
            """)

            disease_rows = []
            pheno_rows = []
            gene_rows = []

            for d in self.diseases.values():
                disease_rows.append((
                    d.disease_id, d.orpha_code, d.omim_id, d.mondo_id, d.gard_id,
                    d.name, d.disorder_type, d.disorder_group, d.icd10, d.icd11,
                    d.age_of_onset, d.inheritance, d.prevalence
                ))

                for p in d.phenotypes:
                    pheno_rows.append((
                        d.disease_id, p.hpo_id, p.hpo_name, p.assertion,
                        p.frequency_text, p.frequency_percentage, p.frequency_category.value,
                        p.onset, p.evidence
                    ))

                for g in d.genes:
                    gene_rows.append((
                        d.disease_id, g.gene_symbol, g.gene_name, g.association_type
                    ))

            cursor.executemany("INSERT INTO diseases VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", disease_rows)
            cursor.executemany("INSERT INTO disease_phenotypes (disease_id, hpo_id, hpo_name, assertion, frequency_text, frequency_percentage, frequency_category, onset, evidence) VALUES (?,?,?,?,?,?,?,?,?)", pheno_rows)
            cursor.executemany("INSERT INTO disease_genes (disease_id, gene_symbol, gene_name, association_type) VALUES (?,?,?,?)", gene_rows)

            conn.commit()
            conn.close()
            logger.info(f"Persisted Disease KB to SQLite at {self.sqlite_path}")
        except Exception as e:
            logger.warning(f"Failed to persist SQLite DB: {e}")

    # Query Interface Methods
    def get_disease_by_id(self, disease_id: str) -> Optional[DiseaseRecord]:
        clean_id = disease_id.strip().upper()
        if not clean_id.startswith("ORPHA:") and clean_id.isdigit():
            clean_id = f"ORPHA:{clean_id}"
        return self.diseases.get(clean_id)

    def search_diseases_by_name(self, query: str, limit: int = 20) -> List[DiseaseRecord]:
        q = query.strip().lower()
        results = []
        for disease in self.diseases.values():
            if q in disease.name.lower():
                results.append(disease)
                if len(results) >= limit:
                    break
        return results

    def get_phenotypes_for_disease(self, disease_id: str) -> List[PhenotypeAssociation]:
        disease = self.get_disease_by_id(disease_id)
        return disease.phenotypes if disease else []

    def get_diseases_for_hpo_id(self, hpo_id: str) -> List[DiseaseRecord]:
        disease_ids = self.hpo_to_diseases.get(hpo_id, [])
        return [self.diseases[did] for did in disease_ids if did in self.diseases]

    def get_phenotype_frequency(self, disease_id: str, hpo_id: str) -> Optional[PhenotypeAssociation]:
        phenotypes = self.get_phenotypes_for_disease(disease_id)
        for p in phenotypes:
            if p.hpo_id == hpo_id:
                return p
        return None

    def get_disease_synonyms(self, disease_id: str) -> List[str]:
        disease = self.get_disease_by_id(disease_id)
        if not disease:
            return []
        syns = [disease.name]
        if disease.omim_id:
            syns.append(disease.omim_id)
        if disease.mondo_id:
            syns.append(disease.mondo_id)
        return syns

    def generate_validation_report(self) -> Dict:
        loader = self.loader or OrphanetLoader()
        annotated_diseases = sum(1 for d in self.diseases.values() if len(d.phenotypes) > 0)
        return {
            "total_diseases_ingested": len(self.diseases),
            "annotated_diseases_with_hpo": annotated_diseases,
            "total_phenotype_associations": sum(len(d.phenotypes) for d in self.diseases.values()),
            "valid_hpo_mappings": loader.valid_hpo_mappings,
            "invalid_hpo_mappings": loader.invalid_hpo_mappings,
            "rejected_records": loader.rejected_records,
            "duplicate_records": loader.duplicate_records,
            "coverage_percentage": round((annotated_diseases / len(self.diseases) * 100.0), 2) if self.diseases else 0.0
        }
