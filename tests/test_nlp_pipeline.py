import pytest
from backend.nlp.preprocessor import TextPreprocessor
from backend.nlp.negation import NegationDetector
from backend.nlp.context import ContextExtractor
from backend.nlp.extractor import SymptomExtractor
from backend.models.phenotype import AssertionStatus, DemographicsInput


def test_text_preprocessor():
    tp = TextPreprocessor()
    text = "I don't have fever. Patient has knee pain."
    clean = tp.clean_text(text)
    assert "do not" in clean
    sents = tp.segment_sentences(text)
    assert len(sents) == 2


def test_negation_detector():
    nd = NegationDetector()
    status, phrase = nd.is_negated("Patient denies any tremors.", "tremors")
    assert status == AssertionStatus.ABSENT

    status, phrase = nd.is_negated("Patient has severe leg weakness.", "leg weakness")
    assert status == AssertionStatus.PRESENT


def test_context_extractor():
    ce = ContextExtractor()
    text = "I am a 65 year old male with knee pain since childhood."
    demographics = ce.extract_context(text)
    assert demographics.age == 65
    assert demographics.sex == "MALE"
    assert demographics.onset_age == 5


def test_symptom_extractor():
    se = SymptomExtractor()
    text = "Patient reports progressive weakness in legs, burning pain in hands, and denies seizures."
    extracted = se.extract_phrases(text)
    assert len(extracted) >= 2
    phrases_text = [e.phrase for e in extracted]
    assert any("weakness" in p for p in phrases_text)
