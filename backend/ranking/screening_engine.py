import logging
from typing import Optional, List, Tuple
from backend.models.observation import DemographicsInput, ClinicalObservation, ObservationStatus
from backend.models.screening import (
    ScreeningRequest, ScreeningResponse, ScreeningStatus, DiseaseCandidate, EvidenceSummary
)
from backend.models.phenotype import SpecificityCategory
from backend.nlp.clinical_analyzer import ClinicalNLPAnalyzer
from backend.ranking.disease_ranker import DiseaseRanker
from backend.ranking.phenotype_weighting import PhenotypeWeighter

logger = logging.getLogger("clinexa.screening_engine")


class RareDiseaseScreeningEngine:
    """
    Master Rare Disease Screening Engine for CLINEXA.
    Combines Clinical NLP, HPO Normalization, Specificity Weighting, Candidate Ranking,
    and Rejection/Abstention Threshold Calibration.
    """
    _instance: Optional['RareDiseaseScreeningEngine'] = None

    def __init__(self, nlp_analyzer: Optional[ClinicalNLPAnalyzer] = None, ranker: Optional[DiseaseRanker] = None):
        self.nlp_analyzer = nlp_analyzer or ClinicalNLPAnalyzer()
        self.ranker = ranker or DiseaseRanker()
        self.weighter = PhenotypeWeighter()

    @classmethod
    def get_instance(cls) -> 'RareDiseaseScreeningEngine':
        if cls._instance is None:
            cls._instance = RareDiseaseScreeningEngine()
        return cls._instance

    def screen(self, text: str, user_demographics: Optional[DemographicsInput] = None) -> ScreeningResponse:
        # Step 1: Execute Phase 4 Clinical NLP & HPO Normalization
        nlp_response = self.nlp_analyzer.analyze(text=text, user_demographics=user_demographics)
        observations = nlp_response.observations

        # Step 2: Execute Disease Ranking
        candidates, summary = self.ranker.rank_diseases(
            observations=observations,
            demographics=nlp_response.patient_context,
            top_k=10
        )

        # Step 3: Rejection & Abstention Decision Calibration
        status, message, final_candidates = self._evaluate_screening_decision(
            observations=observations,
            candidates=candidates,
            summary=summary
        )

        limitations = [
            "Clinexa is an academic research screening support prototype, not a certified diagnostic device.",
            "Missing phenotypes in patient narrative are treated as UNKNOWN and not assumed absent.",
            "Phenotype mappings rely on Human Phenotype Ontology (HPO) and Orphanet clinical annotations."
        ]

        return ScreeningResponse(
            screening_status=status,
            status_message=message,
            candidates=final_candidates,
            evidence_summary=summary,
            patient_observations=observations,
            limitations=limitations
        )

    def _evaluate_screening_decision(
        self,
        observations: List[ClinicalObservation],
        candidates: List[DiseaseCandidate],
        summary: EvidenceSummary
    ) -> Tuple[ScreeningStatus, str, List[DiseaseCandidate]]:
        """
        Determines the 3-tier screening outcome:
        1. NO_SIGNIFICANT_RARE_DISEASE_PATTERN (Green)
        2. INSUFFICIENT_EVIDENCE (Yellow)
        3. POTENTIAL_RARE_DISEASE_PATTERN (Red)
        """
        present_obs = [o for o in observations if o.status == ObservationStatus.PRESENT and o.hpo_id]

        # Rule 1: No active PRESENT phenotypes extracted
        if summary.active_present_phenotypes == 0 or summary.total_patient_ic <= 0:
            return (
                ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
                "No significant rare-disease phenotype pattern detected. No active present clinical phenotypes were identified in the patient narrative.",
                []
            )

        # Rule 2: Common / Nonspecific / Low Multi-Phenotype Count Rejection
        # Common nonspecific symptom presentations (e.g., isolated knee pain + back pain, fatigue, headache)
        # require at least 3 matched phenotypes to form a candidate rare-disease syndrome pattern.
        if summary.active_present_phenotypes <= 2:
            # Check if any candidate has at least 3 matched phenotypes
            max_matched = max([c.matched_phenotype_count for c in candidates], default=0) if candidates else 0
            if max_matched < 3:
                return (
                    ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
                    "No significant rare-disease phenotype pattern detected. The symptoms described represent common or nonspecific clinical features with low discriminatory specificity for rare genetic disorders.",
                    []
                )

        # Rule 3: No candidates or top score below minimum cutoff (3.5)
        if not candidates or summary.max_candidate_score < 3.5:
            return (
                ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
                "No candidate rare disease exceeded the minimum screening compatibility threshold.",
                []
            )

        top_1 = candidates[0]

        # Rule 4: Strong Multi-Phenotype Rare Disease Alignment
        # Requires at least 3 matched phenotypes AND top score >= 10.0 AND coverage >= 0.25
        is_strong_pattern = (
            top_1.screening_score >= 10.0 and 
            top_1.matched_phenotype_count >= 3 and 
            top_1.coverage >= 0.25
        )

        if is_strong_pattern:
            filtered_candidates = [c for c in candidates if c.screening_score >= 3.5][:5]
            return (
                ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN,
                "Potential rare-disease phenotype pattern identified. Multi-phenotype alignment suggests specialist evaluation and diagnostic confirmation.",
                filtered_candidates
            )

        # Rule 5: Ambiguous / Insufficient Evidence
        if top_1.screening_score >= 3.5:
            filtered_candidates = [c for c in candidates if c.screening_score >= 3.5][:3]
            return (
                ScreeningStatus.INSUFFICIENT_EVIDENCE,
                "Insufficient evidence to indicate a distinct rare-disease pattern. Further clinical evaluation and additional phenotypic data are recommended.",
                filtered_candidates
            )

        return (
            ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
            "No significant rare-disease phenotype pattern detected.",
            []
        )
