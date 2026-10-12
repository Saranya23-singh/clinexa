import re
from typing import Tuple


class HistoricalDetector:
    HISTORICAL_PATTERNS = [
        r"\bhad\b.*?\bas\s+a\s+child\b",
        r"\bhad\b.*?\bin\s+(?:the\s+)?past\b",
        r"\bused\tto\s+have\b",
        r"\bhistory\s+of\b",
        r"\bpreviously\b",
        r"\byears\s+ago\b",
        r"\bwhen\s+i\s+was\s+young\b"
    ]

    CURRENT_NEGATION_FOR_HISTORICAL = [
        r"\bhave\s+not\s+had\s+(?:them|it|any)\s+for\b",
        r"\bno\s+longer\b",
        r"\bresolved\b",
        r"\bnever\s+had\s+them\s+since\b",
        r"\bfree\s+of\b"
    ]

    def __init__(self):
        self.hist_regex = re.compile(r"|".join(self.HISTORICAL_PATTERNS), re.IGNORECASE)
        self.curr_neg_regex = re.compile(r"|".join(self.CURRENT_NEGATION_FOR_HISTORICAL), re.IGNORECASE)

    def check_historical(self, text: str) -> Tuple[bool, bool]:
        """
        Returns (is_historical, current_is_negated)
        e.g. "I had seizures as a child but have not had them for ten years."
        --> is_historical = True, current_is_negated = True
        """
        text_lower = text.lower()
        is_hist = bool(self.hist_regex.search(text_lower))
        curr_neg = bool(self.curr_neg_regex.search(text_lower))
        return is_hist, curr_neg
