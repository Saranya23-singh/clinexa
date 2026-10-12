import re
from typing import Tuple
from backend.models.observation import ProgressionType, SeverityType


class QualifiersExtractor:
    def __init__(self):
        pass

    def extract_progression(self, text: str) -> ProgressionType:
        text_lower = text.lower()
        if re.search(r"\b(progressive|worsening|getting worse|deteriorating|gradual(?:ly)? worsening)\b", text_lower):
            return ProgressionType.PROGRESSIVE
        elif re.search(r"\b(stable|unchanged)\b", text_lower):
            return ProgressionType.STABLE
        elif re.search(r"\b(intermittent|sometimes|comes and goes|fluctuating)\b", text_lower):
            return ProgressionType.INTERMITTENT
        elif re.search(r"\b(episodic|recurrent|paroxysmal)\b", text_lower):
            return ProgressionType.EPISODIC
        elif re.search(r"\b(improving|getting better)\b", text_lower):
            return ProgressionType.IMPROVING
        return ProgressionType.UNKNOWN

    def extract_severity(self, text: str) -> SeverityType:
        text_lower = text.lower()
        if re.search(r"\b(debilitating|incapacitating|extreme|incapable)\b", text_lower):
            return SeverityType.DEBILITATING
        elif re.search(r"\b(severe|intense|unbearable)\b", text_lower):
            return SeverityType.SEVERE
        elif re.search(r"\b(moderate)\b", text_lower):
            return SeverityType.MODERATE
        elif re.search(r"\b(mild|slight|minor)\b", text_lower):
            return SeverityType.MILD
        return SeverityType.UNKNOWN
