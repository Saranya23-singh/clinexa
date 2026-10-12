import re
from typing import Tuple, Optional


class TemporalExtractor:
    NUMBER_MAP = {
        "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
        "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
        "eleven": 11, "twelve": 12
    }

    def __init__(self):
        pass

    def extract_temporal(self, text: str) -> Tuple[Optional[str], Optional[int], Optional[int]]:
        """
        Returns (temporal_expression, duration_months, onset_age)
        """
        text_lower = text.lower()
        temporal_expr = None
        duration_months = None
        onset_age = None

        # 1. Check Duration (e.g., "for two years", "for 3 months", "over 6 months", "for ten years")
        dur_match = re.search(r"\b(?:for|over|past|last)\s+(?:the\s+)?(\w+|\d+)\s+(year|yr|month|mo|week|wk|day|d)(?:s)?\b", text_lower)
        if dur_match:
            temporal_expr = dur_match.group(0).strip()
            num_str = dur_match.group(1)
            unit_str = dur_match.group(2)

            num = self.NUMBER_MAP.get(num_str, None)
            if num is None:
                try:
                    num = int(num_str)
                except ValueError:
                    num = None

            if num is not None:
                if "year" in unit_str or "yr" in unit_str:
                    duration_months = num * 12
                elif "month" in unit_str or "mo" in unit_str:
                    duration_months = num
                elif "week" in unit_str or "wk" in unit_str:
                    duration_months = max(1, num // 4)

        # 2. Check Onset (e.g., "since childhood", "started at age 12", "since age 8")
        if re.search(r"\b(?:since|in)\s+childhood\b", text_lower):
            if not temporal_expr:
                temporal_expr = "since childhood"
            onset_age = 5
        else:
            onset_match = re.search(r"\b(?:started|began|onset)\s+(?:at\s+)?age\s+(\d{1,3})\b", text_lower)
            if onset_match:
                if not temporal_expr:
                    temporal_expr = onset_match.group(0).strip()
                try:
                    onset_age = int(onset_match.group(1))
                except ValueError:
                    pass

        return temporal_expr, duration_months, onset_age
