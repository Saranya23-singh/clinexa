import logging
from typing import List, Dict, Set, Optional, Tuple
from backend.models.observation import ClinicalObservation, ObservationStatus, DemographicsInput
from backend.models.screening import (
    DiseaseCandidate, SupportingPhenotype, ContradictingPhenotype,
    UnreportedPhenotype, EvidenceSummary
)
from backend.models.disease import DiseaseRecord, PhenotypeAssociation, FrequencyCategory
from backend.ranking.knowledge_base import DiseaseKnowledgeBase
from backend.ranking.phenotype_weighting import PhenotypeWeighter
from backend.phenotype.hpo_loader import HPOLoader

logger = logging.getLogger("clinexa.disease_ranker")


class DiseaseRanker:
    def __init__(self, kb: Optional[DiseaseKnowledgeBase] = None, hpo_loader: Optional[HPOLoader] = None):
        self.kb = kb or DiseaseKnowledgeBase.get_instance()
        self.hpo_loader = hpo_loader or HPOLoader.get_instance()
        self.weighter = PhenotypeWeighter(hpo_loader=self.hpo_loader)

    def rank_diseases(
        self,
        observations: List[ClinicalObservation],
        demographics: Optional[DemographicsInput] = None,
        top_k: int = 10
    ) -> Tuple[List[DiseaseCandidate], EvidenceSummary]:
        """
        Ranks candidate rare diseases deterministically based on structured patient phenotypes.
        """
        # Filter PRESENT patient observations
        present_obs = [o for o in observations if o.status == ObservationStatus.PRESENT and o.hpo_id]
        absent_obs = [o for o in observations if o.status == ObservationStatus.ABSENT and o.hpo_id]
        fam_obs = [o for o in observations if o.status == ObservationStatus.FAMILY_HISTORY]
        hist_obs = [o for o in observations if o.status == ObservationStatus.HISTORICAL]

        # Calculate Total Patient Information Content (IC_total)
        patient_hpo_ids = set()
        total_patient_ic = 0.0

        for obs in present_obs:
            patient_hpo_ids.add(obs.hpo_id)
            ic = self.weighter.get_information_content(obs.hpo_id)
            total_patient_ic += ic

        if not present_obs or total_patient_ic <= 0:
            summary = EvidenceSummary(
                total_patient_observations=len(observations),
                active_present_phenotypes=0,
                absent_negated_phenotypes=len(absent_obs),
                family_history_phenotypes=len(fam_obs),
                historical_phenotypes=len(hist_obs),
                total_patient_ic=0.0,
                max_candidate_score=0.0,
                candidate_retrieval_count=0
            )
            return [], summary

        # 1. Candidate Retrieval: Find diseases matching any patient PRESENT HPO ID or DAG ancestor
        candidate_disease_ids: Set[str] = set()
        expanded_patient_hpo: Dict[str, Set[str]] = {} # original_hpo -> set of related hpos (self + ancestors)

        for hpo_id in patient_hpo_ids:
            ancestors = self.hpo_loader.get_ancestors(hpo_id)
            related = ancestors.union({hpo_id})
            expanded_patient_hpo[hpo_id] = related

            for rel_hpo in related:
                matched_ids = self.kb.hpo_to_diseases.get(rel_hpo, [])
                candidate_disease_ids.update(matched_ids)

        logger.info(f"Retrieved {len(candidate_disease_ids)} candidate diseases for {len(present_obs)} present phenotypes.")

        # 2. Evaluate Candidates
        candidate_results: List[DiseaseCandidate] = []

        patient_absent_hpo_ids = {o.hpo_id for o in absent_obs if o.hpo_id}

        for disease_id in candidate_disease_ids:
            disease = self.kb.get_disease_by_id(disease_id)
            if not disease or not disease.phenotypes:
                continue

            disease_pheno_map: Dict[str, PhenotypeAssociation] = {p.hpo_id: p for p in disease.phenotypes}

            matched_ic = 0.0
            matched_weighted = 0.0
            matched_count = 0
            supporting_list: List[SupportingPhenotype] = []

            # Check Positive Matches
            for obs in present_obs:
                p_id = obs.hpo_id
                ic = self.weighter.get_information_content(p_id)

                # Check exact or ancestor match
                matched_disease_pheno: Optional[PhenotypeAssociation] = None
                if p_id in disease_pheno_map:
                    matched_disease_pheno = disease_pheno_map[p_id]
                else:
                    # Check if any disease phenotype is ancestor/descendant
                    for dp_id, dp_assoc in disease_pheno_map.items():
                        if dp_id in expanded_patient_hpo[p_id] or p_id in self.hpo_loader.get_ancestors(dp_id):
                            matched_disease_pheno = dp_assoc
                            break

                if matched_disease_pheno:
                    matched_count += 1
                    w_freq = self.weighter.get_frequency_multiplier(
                        matched_disease_pheno.frequency_category,
                        matched_disease_pheno.frequency_percentage
                    )
                    weight_contrib = ic * w_freq
                    matched_ic += ic
                    matched_weighted += weight_contrib

                    supporting_list.append(SupportingPhenotype(
                        hpo_id=p_id,
                        hpo_term=obs.hpo_term or matched_disease_pheno.hpo_name or p_id,
                        ic_weight=round(ic, 3),
                        frequency_category=matched_disease_pheno.frequency_category,
                        frequency_percentage=matched_disease_pheno.frequency_percentage
                    ))

            if matched_count == 0:
                continue

            # Coverage Ratio
            coverage = min(1.0, matched_ic / max(0.1, total_patient_ic))
            raw_score = matched_weighted * coverage

            # Check Negative Evidence (Contradictions)
            contradicting_list: List[ContradictingPhenotype] = []
            total_penalty = 0.0

            for abs_id in patient_absent_hpo_ids:
                if abs_id in disease_pheno_map:
                    dp_assoc = disease_pheno_map[abs_id]
                    # Only penalize if disease characteristically has this phenotype (FREQUENT/VERY_FREQUENT/OBLIGATE)
                    if dp_assoc.frequency_category in (FrequencyCategory.VERY_FREQUENT, FrequencyCategory.OBLIGATE, FrequencyCategory.FREQUENT):
                        abs_ic = self.weighter.get_information_content(abs_id)
                        penalty = 0.20 * abs_ic * self.weighter.get_frequency_multiplier(dp_assoc.frequency_category, dp_assoc.frequency_percentage)
                        total_penalty += penalty
                        contradicting_list.append(ContradictingPhenotype(
                            hpo_id=abs_id,
                            hpo_term=dp_assoc.hpo_name or abs_id,
                            ic_weight=round(abs_ic, 3),
                            frequency_category=dp_assoc.frequency_category,
                            penalty_contribution=round(penalty, 3)
                        ))

            # Age and Onset Compatibility Assessment
            onset_multiplier = 1.0
            onset_rationale = "Compatible"

            if demographics and demographics.age is not None:
                patient_age = demographics.age
                disease_onset = (disease.age_of_onset or "").lower()

                if patient_age > 60 and any(early in disease_onset for early in ["antenatal", "neonatal", "infancy"]):
                    if "adult" not in disease_onset and "all ages" not in disease_onset:
                        onset_multiplier = 0.75
                        onset_rationale = f"Age incompatibility: Patient age {patient_age} vs disease onset '{disease.age_of_onset}'"

            # Compute Net Compatibility Score
            net_score = max(0.0, (raw_score - total_penalty) * onset_multiplier)

            # Find Unreported Key Disease Phenotypes (Top 3 highest frequency/IC)
            unreported_list: List[UnreportedPhenotype] = []
            matched_hpo_ids = {s.hpo_id for s in supporting_list}

            sorted_disease_phenos = sorted(
                [p for p in disease.phenotypes if p.hpo_id not in matched_hpo_ids and p.hpo_id not in patient_absent_hpo_ids],
                key=lambda p: (self.weighter.get_frequency_multiplier(p.frequency_category), self.weighter.get_information_content(p.hpo_id)),
                reverse=True
            )

            for dp in sorted_disease_phenos[:3]:
                unreported_list.append(UnreportedPhenotype(
                    hpo_id=dp.hpo_id,
                    hpo_term=dp.hpo_name or dp.hpo_id,
                    frequency_category=dp.frequency_category
                ))

            # Explainability rationale
            rationale = (
                f"Matched {matched_count}/{len(present_obs)} patient phenotypes with {round(coverage*100, 1)}% coverage. "
                f"Raw weighted score: {round(raw_score, 2)}, Contradiction penalty: {round(total_penalty, 2)}."
            )

            candidate_obj = DiseaseCandidate(
                disease_id=disease.disease_id,
                name=disease.name,
                orpha_code=disease.orpha_code,
                omim_id=disease.omim_id,
                mondo_id=disease.mondo_id,
                screening_score=round(net_score, 2),
                raw_weighted_score=round(raw_score, 2),
                coverage=round(coverage, 3),
                matched_phenotype_count=matched_count,
                total_disease_phenotype_count=len(disease.phenotypes),
                supporting_phenotypes=supporting_list,
                contradicting_phenotypes=contradicting_list,
                unreported_important_phenotypes=unreported_list,
                onset_compatibility=onset_rationale,
                evidence_rationale=rationale
            )
            candidate_results.append(candidate_obj)

        # Sort candidates by screening score descending
        candidate_results.sort(key=lambda c: c.screening_score, reverse=True)

        max_score = candidate_results[0].screening_score if candidate_results else 0.0

        summary = EvidenceSummary(
            total_patient_observations=len(observations),
            active_present_phenotypes=len(present_obs),
            absent_negated_phenotypes=len(absent_obs),
            family_history_phenotypes=len(fam_obs),
            historical_phenotypes=len(hist_obs),
            total_patient_ic=round(total_patient_ic, 2),
            max_candidate_score=round(max_score, 2),
            candidate_retrieval_count=len(candidate_results)
        )

        return candidate_results[:top_k], summary
