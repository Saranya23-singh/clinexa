import logging
from typing import Optional, List, Tuple, Dict, Any
from backend.models.observation import DemographicsInput, ClinicalObservation, ObservationStatus
from backend.models.screening import (
    ScreeningRequest, ScreeningResponse, ScreeningStatus, DiseaseCandidate, EvidenceSummary
)
from backend.models.questionnaire import (
    StructuredQuestionnaire,
    ClarifyingResponse,
    CommonDifferentialCandidate,
    DoctorPreparationSummary
)
from backend.models.phenotype import SpecificityCategory
from backend.nlp.clinical_analyzer import ClinicalNLPAnalyzer
from backend.ranking.disease_ranker import DiseaseRanker
from backend.ranking.phenotype_weighting import PhenotypeWeighter
from backend.ranking.common_differentials import CommonDifferentialKnowledgeBase
from backend.services.doctor_prep_service import DoctorPreparationService

logger = logging.getLogger("clinexa.screening_engine")


class RareDiseaseScreeningEngine:
    """
    Master Clinical Screening Engine for CLINEXA.
    Integrates:
    1. Clinical NLP & HPO normalization
    2. Structured questionnaire details & clarifying response context
    3. Curated Common Differential Considerations
    4. Deterministic Orphanet Rare-Disease Phenotype Ranking
    5. Calibrated Rejection/Abstention Decision Framework
    6. Doctor Consultation Preparation & Red-Flag Safety Checks
    """
    _instance: Optional['RareDiseaseScreeningEngine'] = None

    def __init__(self, nlp_analyzer: Optional[ClinicalNLPAnalyzer] = None, ranker: Optional[DiseaseRanker] = None):
        self.nlp_analyzer = nlp_analyzer or ClinicalNLPAnalyzer()
        self.ranker = ranker or DiseaseRanker()
        self.weighter = PhenotypeWeighter()
        self.differentials_kb = CommonDifferentialKnowledgeBase()
        self.doctor_prep_service = DoctorPreparationService()

    @classmethod
    def get_instance(cls) -> 'RareDiseaseScreeningEngine':
        if cls._instance is None:
            cls._instance = RareDiseaseScreeningEngine()
        return cls._instance

    def screen(
        self,
        text: str,
        user_demographics: Optional[DemographicsInput] = None,
        questionnaires: Optional[StructuredQuestionnaire] = None,
        clarifying_responses: Optional[List[ClarifyingResponse]] = None
    ) -> ScreeningResponse:
        # Merge structured questionnaire data into demographics context if missing
        active_demographics = user_demographics or DemographicsInput()
        if questionnaires:
            dur = questionnaires.get_duration()
            if dur and dur.duration_value and not active_demographics.duration_months:
                unit = str(dur.duration_unit or "").lower()
                try:
                    val = float(dur.duration_value)
                    if "year" in unit:
                        active_demographics.duration_months = int(val * 12)
                    elif "month" in unit:
                        active_demographics.duration_months = int(val)
                except (ValueError, TypeError):
                    pass

            prog = questionnaires.get_progression()
            if prog and prog.trajectory and not active_demographics.progression:
                prog_val = prog.trajectory
                active_demographics.progression = prog_val.value if hasattr(prog_val, "value") else str(prog_val)

            fam = questionnaires.get_family_history()
            if fam and not active_demographics.family_history:
                fam_desc = fam.explanation or fam.notes or fam.has_relative
                if fam_desc:
                    active_demographics.family_history = fam_desc

        # Step 1: Execute Clinical NLP & HPO Normalization
        nlp_response = self.nlp_analyzer.analyze(text=text, user_demographics=active_demographics)
        observations = nlp_response.observations

        # Step 2: Execute Rare Disease Candidate Ranking
        candidates, summary = self.ranker.rank_diseases(
            observations=observations,
            demographics=nlp_response.patient_context,
            top_k=10
        )

        # Step 3: Rejection & Abstention Decision Calibration
        status, message, status_reason, final_candidates = self._evaluate_screening_decision(
            observations=observations,
            candidates=candidates,
            summary=summary
        )

        # Step 4: Evaluate Curated Common Differential Considerations (Part 4)
        common_differentials = self.differentials_kb.evaluate_differentials(
            observations=observations,
            questionnaires=questionnaires,
            narrative_text=text
        )

        # Step 5: Generate Doctor Consultation Preparation Package (Part 5)
        demographics_dict = active_demographics.model_dump() if hasattr(active_demographics, 'model_dump') else {}
        doctor_prep = self.doctor_prep_service.generate_doctor_preparation(
            narrative=text,
            observations=observations,
            questionnaires=questionnaires,
            clarifying_responses=clarifying_responses,
            demographics=demographics_dict
        )

        limitations = [
            "Clinexa is an academic research screening support prototype, not a certified diagnostic device.",
            "Common conditions and rare-disease candidates are presented separately and cannot be directly compared on a single probability scale.",
            "Missing phenotypes in the patient narrative are treated as UNKNOWN and not assumed absent.",
            "Phenotype mappings rely on Human Phenotype Ontology (HPO) and Orphanet clinical annotations."
        ]

        return ScreeningResponse(
            screening_status=status,
            status_message=message,
            status_reason=status_reason,
            common_differentials=common_differentials,
            candidates=final_candidates,
            evidence_summary=summary,
            patient_observations=observations,
            doctor_preparation=doctor_prep,
            limitations=limitations
        )

    def _evaluate_screening_decision(
        self,
        observations: List[ClinicalObservation],
        candidates: List[DiseaseCandidate],
        summary: EvidenceSummary
    ) -> Tuple[ScreeningStatus, str, str, List[DiseaseCandidate]]:
        """
        Determines the 3-tier screening outcome:
        1. NO_SIGNIFICANT_RARE_DISEASE_PATTERN (Green)
        2. INSUFFICIENT_EVIDENCE (Yellow)
        3. POTENTIAL_RARE_DISEASE_PATTERN (Red)
        Returns (status, status_message, status_reason, filtered_candidates)
        """
        # Rule 1: No active PRESENT phenotypes extracted
        if summary.active_present_phenotypes == 0 or summary.total_patient_ic <= 0:
            return (
                ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
                "No significant rare-disease phenotype pattern detected.",
                "No active present clinical phenotypes with established disease specificity were identified in the patient narrative.",
                []
            )

        # Rule 2: Common / Nonspecific / Low Multi-Phenotype Count Rejection
        if summary.active_present_phenotypes <= 2:
            max_matched = max([c.matched_phenotype_count for c in candidates], default=0) if candidates else 0
            if max_matched < 3:
                return (
                    ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
                    "No significant rare-disease phenotype pattern detected.",
                    "The symptoms described represent common or isolated complaints. A minimum constellation of multi-system findings is required to distinguish a rare genetic syndrome.",
                    []
                )

        # Rule 3: No candidates or top score below cutoff (3.5)
        if not candidates or summary.max_candidate_score < 3.5:
            return (
                ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
                "No significant rare-disease phenotype pattern detected.",
                "None of the evaluated Orphanet rare disease profiles exceeded the minimum evidence-compatibility threshold.",
                []
            )

        top_1 = candidates[0]

        # Rule 4: Strong Multi-Phenotype Rare Disease Alignment
        is_strong_pattern = (
            top_1.screening_score >= 10.0 and 
            top_1.matched_phenotype_count >= 3 and 
            top_1.coverage >= 0.25
        )

        if is_strong_pattern:
            filtered_candidates = [c for c in candidates if c.screening_score >= 3.5][:5]
            return (
                ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN,
                "Potential rare-disease phenotype pattern identified.",
                f"Multi-phenotype alignment detected across {top_1.matched_phenotype_count} clinical features corresponding to {top_1.name}. Specialist clinical genetics or multidisciplinary evaluation is warranted.",
                filtered_candidates
            )

        # Rule 5: Ambiguous / Insufficient Evidence
        if top_1.screening_score >= 3.5:
            filtered_candidates = [c for c in candidates if c.screening_score >= 3.5][:3]
            return (
                ScreeningStatus.INSUFFICIENT_EVIDENCE,
                "Insufficient evidence to indicate a distinct rare-disease pattern.",
                "Partial phenotype overlap was detected, but key pathognomonic markers are unconfirmed. Further targeted diagnostic testing and longitudinal observation are recommended.",
                filtered_candidates
            )

        return (
            ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN,
            "No significant rare-disease phenotype pattern detected.",
            "Symptoms do not align with characteristic rare syndrome clusters.",
            []
        )
