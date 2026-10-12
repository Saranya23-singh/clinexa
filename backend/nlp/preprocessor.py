import re
from typing import List


class TextPreprocessor:
    def __init__(self):
        pass

    def clean_text(self, text: str) -> str:
        if not text:
            return ""
        # Expand common contractions
        text = re.sub(r"\bcan't\b", "cannot", text, flags=re.IGNORECASE)
        text = re.sub(r"\bwon't\b", "will not", text, flags=re.IGNORECASE)
        text = re.sub(r"\bdon't\b", "do not", text, flags=re.IGNORECASE)
        text = re.sub(r"\bdoesn't\b|\bdidn't\b", "does not", text, flags=re.IGNORECASE)
        text = re.sub(r"\bhasn't\b|\bhaven't\b", "has not", text, flags=re.IGNORECASE)
        # Normalize whitespace
        text = re.sub(r"\s+", " ", text).strip()
        return text

    def segment_sentences(self, text: str) -> List[str]:
        cleaned = self.clean_text(text)
        if not cleaned:
            return []
        # Split by sentence boundaries (. ! ? ;)
        sentences = re.split(r'(?<=[.!?;\n])\s+', cleaned)
        return [s.strip() for s in sentences if s.strip()]
