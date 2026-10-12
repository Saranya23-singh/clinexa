import re
from typing import Tuple, Optional


class FamilyHistoryDetector:
    RELATIVES_PATTERNS = [
        (r"\bmy\s+mother\b|\bmom\b|\bmaternal\b", "mother"),
        (r"\bmy\s+father\b|\bdad\b|\bpaternal\b", "father"),
        (r"\bmy\s+brother\b", "brother"),
        (r"\bmy\s+sister\b", "sister"),
        (r"\bmy\s+uncle\b", "uncle"),
        (r"\bmy\s+aunt\b", "aunt"),
        (r"\bmy\s+grandfather\b|\bgrandpa\b", "grandfather"),
        (r"\bmy\s+grandmother\b|\bgrandma\b", "grandmother"),
        (r"\bmy\s+parent(?:s)?\b", "parent"),
        (r"\bmy\s+child\b|\bmy\s+son\b|\bmy\s+daughter\b", "child"),
        (r"\bfamily\s+history\s+of\b", "family")
    ]

    def __init__(self):
        pass

    def check_family_history(self, text: str) -> Tuple[bool, Optional[str]]:
        text_lower = text.lower()
        for pattern, relative in self.RELATIVES_PATTERNS:
            if re.search(pattern, text_lower):
                # Ensure it's not "my legs", "my hands", "my symptoms"
                return True, relative
        return False, None
