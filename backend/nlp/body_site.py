import re
from typing import Optional


class BodySiteExtractor:
    BODY_SITES = [
        (r"\b(?:both\s+)?knees?\b", "bilateral knees"),
        (r"\b(?:both\s+)?legs?\b", "legs"),
        (r"\b(?:both\s+)?hands?\b", "hands"),
        (r"\b(?:both\s+)?feet\b|\bfoot\b", "feet"),
        (r"\b(?:both\s+)?arms?\b", "arms"),
        (r"\b(?:lower\s+|upper\s+)?back\b", "back"),
        (r"\babdomen\b|\bstomach\b|\belly\b", "abdomen"),
        (r"\bchest\b", "chest"),
        (r"\bhead\b", "head"),
        (r"\beyes?\b|\bvision\b", "eyes"),
        (r"\bear(?:s)?\b|\bhearing\b", "ears"),
        (r"\bthroat\b|\bswallowing\b", "throat"),
        (r"\bmuscles?\b", "muscles"),
        (r"\bjoints?\b", "joints"),
        (r"\bskin\b", "skin"),
        (r"\bheart\b", "heart"),
        (r"\bkidney(?:s)?\b|\brenal\b", "kidneys")
    ]

    def __init__(self):
        pass

    def extract_body_site(self, text: str) -> Optional[str]:
        text_lower = text.lower()
        for pattern, site in self.BODY_SITES:
            if re.search(pattern, text_lower):
                return site
        return None
