import re
import logging
from typing import List, Optional
from backend.models.observation import (
    ClinicalObservation, ObservationStatus, ProgressionType, SeverityType,
    NLPAnalyzeResponse, DemographicsInput
)
from backend.models.phenotype import PhenotypeStatus, AssertionStatus, SpecificityCategory
from backend.nlp.preprocessor import TextPreprocessor
from backend.nlp.extractor import SymptomExtractor
from backend.nlp.negation import NegationDetector
from backend.nlp.context import ContextExtractor
from backend.nlp.family_history import FamilyHistoryDetector
from backend.nlp.historical import HistoricalDetector
from backend.nlp.body_site import BodySiteExtractor
from backend.nlp.qualifiers import QualifiersExtractor
from backend.nlp.temporal import TemporalExtractor
from backend.phenotype.normalizer import PhenotypeNormalizer

logger = logging.getLogger("clinexa.clinical_analyzer")


class ClinicalNLPAnalyzer:
    def __init__(self, normalizer: Optional[PhenotypeNormalizer] = None):
        self.preprocessor = TextPreprocessor()
        self.symptom_extractor = SymptomExtractor()
        self.negation_detector = NegationDetector()
        self.context_extractor = ContextExtractor()
        self.family_detector = FamilyHistoryDetector()
        self.hist_detector = HistoricalDetector()
        self.site_extractor = BodySiteExtractor()
        self.qualifiers_extractor = QualifiersExtractor()
        self.temporal_extractor = TemporalExtractor()
        self.normalizer = normalizer or PhenotypeNormalizer(use_embeddings=True)

    def analyze(self, text: str, user_demographics: Optional[DemographicsInput] = None) -> NLPAnalyzeResponse:
        patient_context = self.context_extractor.extract_context(text, user_demographics=user_demographics)

        sentences = self.preprocessor.segment_sentences(text)
        observations: List[ClinicalObservation] = []
        unresolved_phrases: List[str] = []

        for sent in sentences:
            # Check sentence-level historical & family context
            sent_is_hist, sent_curr_neg = self.hist_detector.check_historical(sent)

            # Split sentence into clauses
            clauses = re.split(r'[,;]|\b(?:but|however|although|whereas)\b', sent)

            for clause in clauses:
                raw_clause = clause.strip()
                if not raw_clause:
                    continue

                # Check clause-level family history context
                is_fam_hist, relative = self.family_detector.check_family_history(raw_clause)

                # Check historical context
                is_hist, curr_neg_for_hist = self.hist_detector.check_historical(raw_clause)
                if sent_is_hist and sent_curr_neg:
                    is_hist = True
                    curr_neg_for_hist = True

                # Extract phrase candidates from clause
                extracted_phrases = self.symptom_extractor.extract_phrases(raw_clause)

                for item in extracted_phrases:
                    phrase = item.phrase
                    body_site = self.site_extractor.extract_body_site(raw_clause) or self.site_extractor.extract_body_site(phrase)
                    progression = self.qualifiers_extractor.extract_progression(raw_clause)
                    severity = self.qualifiers_extractor.extract_severity(raw_clause)
                    temporal_expr, duration_mo, onset = self.temporal_extractor.extract_temporal(sent)

                    # Check negation
                    item_assertion, _ = self.negation_detector.is_negated(raw_clause, phrase)

                    # Determine Observation Status
                    if is_fam_hist:
                        status = ObservationStatus.FAMILY_HISTORY
                    elif is_hist and curr_neg_for_hist:
                        status = ObservationStatus.HISTORICAL
                    elif item_assertion == AssertionStatus.ABSENT:
                        status = ObservationStatus.ABSENT
                    else:
                        status = ObservationStatus.PRESENT

                    # HPO Normalization
                    norm_res = self.normalizer.normalize_phrase(phrase, assertion=item_assertion)

                    if norm_res.status == PhenotypeStatus.NORMALIZED:
                        obs = ClinicalObservation(
                            original_text=phrase,
                            hpo_id=norm_res.hpo_id,
                            hpo_term=norm_res.hpo_term,
                            status=status,
                            confidence=norm_res.confidence,
                            body_site=body_site,
                            relative=relative if is_fam_hist else None,
                            temporal_expression=temporal_expr,
                            duration_months=duration_mo,
                            onset_age=onset,
                            progression=progression,
                            severity=severity,
                            information_content=norm_res.information_content,
                            specificity_category=norm_res.specificity_category,
                            source_sentence=sent
                        )
                        observations.append(obs)
                    else:
                        unresolved_phrases.append(phrase)
                        obs = ClinicalObservation(
                            original_text=phrase,
                            hpo_id=None,
                            hpo_term=None,
                            status=ObservationStatus.UNRESOLVED,
                            confidence=0.0,
                            body_site=body_site,
                            relative=relative if is_fam_hist else None,
                            temporal_expression=temporal_expr,
                            duration_months=duration_mo,
                            onset_age=onset,
                            progression=progression,
                            severity=severity,
                            information_content=0.0,
                            specificity_category=SpecificityCategory.COMMON_NONSPECIFIC,
                            source_sentence=sent
                        )
                        observations.append(obs)

        summary_msg = f"Analyzed patient narrative. Extracted {len(observations)} clinical observations ({len([o for o in observations if o.status != ObservationStatus.UNRESOLVED])} HPO mapped, {len(unresolved_phrases)} unresolved)."

        return NLPAnalyzeResponse(
            observations=observations,
            unresolved_phrases=unresolved_phrases,
            patient_context=patient_context,
            summary=summary_msg
        )
