import re
from typing import Tuple
from backend.models.phenotype import AssertionStatus


class NegationDetector:
    PRE_NEGATION_PATTERNS = [
        r"\bno\b", r"\bnot\b", r"\bnever\b", r"\bdenies\b", r"\bdenied\b", r"\bdeny\b",
        r"\bwithout\b", r"\bfree of\b", r"\babsence of\b", r"\babsent\b",
        r"\bdoes not have\b", r"\bdo not have\b", r"\bdid not have\b",
        r"\bdon't\b", r"\bdoesn't\b", r"\bdidn't\b",
        r"\bhas no\b", r"\bhave no\b", r"\bhad no\b",
        r"\brules out\b", r"\bruled out\b", r"\bnegative for\b",
        r"\bnever experienced\b", r"\bno history of\b", r"\bnever had\b"
    ]

    POST_NEGATION_PATTERNS = [
        r"\bis absent\b", r"\bwas absent\b", r"\bare absent\b",
        r"\bwas not observed\b", r"\bis not present\b", r"\bwas not present\b",
        r"\bwere not present\b", r"\bwas ruled out\b"
    ]

    def __init__(self):
        self.pre_regex = re.compile(r"|".join(self.PRE_NEGATION_PATTERNS), re.IGNORECASE)
        self.post_regex = re.compile(r"|".join(self.POST_NEGATION_PATTERNS), re.IGNORECASE)

    def is_negated(self, sentence: str, target_phrase: str) -> Tuple[AssertionStatus, str]:
        sent_lower = sentence.lower()
        target_lower = target_phrase.lower()

        # 1. Check if the target phrase itself contains explicit negation triggers
        if self.pre_regex.search(target_lower):
            return AssertionStatus.ABSENT, target_phrase

        if target_lower not in sent_lower:
            # Fallback: check if containing sentence has negation trigger
            if self.pre_regex.search(sent_lower):
                return AssertionStatus.ABSENT, target_phrase
            return AssertionStatus.PRESENT, target_phrase

        pos = sent_lower.find(target_lower)
        prefix = sent_lower[:pos]
        suffix = sent_lower[pos + len(target_lower):]

        # 2. Check pre-negation triggers in prefix window
        if self.pre_regex.search(prefix):
            return AssertionStatus.ABSENT, target_phrase

        # 3. Check post-negation triggers in suffix window
        if self.post_regex.search(suffix):
            return AssertionStatus.ABSENT, target_phrase

        return AssertionStatus.PRESENT, target_phrase
