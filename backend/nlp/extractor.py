import re
from typing import List, Dict
from backend.nlp.preprocessor import TextPreprocessor
from backend.nlp.negation import NegationDetector
from backend.models.phenotype import AssertionStatus


class ExtractedPhrase:
    def __init__(self, phrase: str, sentence: str, assertion: AssertionStatus):
        self.phrase = phrase
        self.sentence = sentence
        self.assertion = assertion


class SymptomExtractor:
    FILLER_PREFIXES = [
        r"^i\s+(?:have|experience|feel|suffer\s+from|notice|have\s+been\s+having|am\s+experiencing)\s+",
        r"^(?:the\s+)?patient\s+(?:reports|complains\s+of|presents\s+with|suffers\s+from|has)\s+",
        r"^(?:my|his|her)\s+",
        r"^(?:there\s+is|there\s+are)\s+",
        r"^(?:experiencing|suffering\s+from|having)\s+"
    ]

    NOISE_WORDS = {"and", "with", "also", "including", "such", "as", "over", "the", "a", "an", "last", "few", "recent", "years", "months", "days"}

    def __init__(self):
        self.preprocessor = TextPreprocessor()
        self.negation_detector = NegationDetector()

    def clean_phrase(self, phrase: str) -> str:
        p = phrase.strip().lower()
        for prefix_pat in self.FILLER_PREFIXES:
            p = re.sub(prefix_pat, "", p, flags=re.IGNORECASE).strip()

        # Remove trailing temporal or context expressions (e.g. "when walking", "over 2 years")
        p = re.split(r"\b(when|while|for\s+\d+|over\s+\d+|since)\b", p)[0].strip()
        return p

    def extract_phrases(self, text: str) -> List[ExtractedPhrase]:
        sentences = self.preprocessor.segment_sentences(text)
        extracted: List[ExtractedPhrase] = []
        seen_phrases = set()

        for sent in sentences:
            # Split sentence by conjunctions, commas, semicolons
            clauses = re.split(r'[,;]|(?:\b(?:and|but|as well as)\b)', sent)
            for clause in clauses:
                raw_clause = clause.strip()
                if not raw_clause:
                    continue

                cleaned = self.clean_phrase(raw_clause)
                if not cleaned or len(cleaned) < 3 or cleaned in self.NOISE_WORDS:
                    continue

                # Check negation
                assertion, _ = self.negation_detector.is_negated(sent, raw_clause)

                if cleaned not in seen_phrases:
                    seen_phrases.add(cleaned)
                    extracted.append(ExtractedPhrase(phrase=cleaned, sentence=sent, assertion=assertion))

        return extracted
