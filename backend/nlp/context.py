import re
from typing import Optional
from backend.models.phenotype import DemographicsInput


class ContextExtractor:
    def __init__(self):
        pass

    def extract_context(self, text: str, user_demographics: Optional[DemographicsInput] = None) -> DemographicsInput:
        context = DemographicsInput()
        if user_demographics:
            context.age = user_demographics.age
            context.sex = user_demographics.sex
            context.onset_age = user_demographics.onset_age
            context.duration_months = user_demographics.duration_months
            context.progression = user_demographics.progression
            context.severity = user_demographics.severity
            context.family_history = user_demographics.family_history

        text_lower = text.lower()

        # Extract Age if not provided
        if context.age is None:
            age_match = re.search(r"\b(\d{1,3})\s*(?:-| )(?:year|yr)(?:s)?(?:\s*|-)(?:old|of age)\b", text_lower)
            if not age_match:
                age_match = re.search(r"\bage\s*(\d{1,3})\b", text_lower)
            if not age_match:
                age_match = re.search(r"\b(\d{1,3})\s*(?:y/o|yo)\b", text_lower)
            if age_match:
                try:
                    context.age = int(age_match.group(1))
                except ValueError:
                    pass

        # Extract Sex if not provided
        if context.sex is None:
            if re.search(r"\b(female|woman|girl|mother|sister|daughter|she|her)\b", text_lower):
                context.sex = "FEMALE"
            elif re.search(r"\b(male|man|boy|father|brother|son|he|his)\b", text_lower):
                context.sex = "MALE"

        # Extract Onset Age if not provided
        if context.onset_age is None:
            if re.search(r"\b(?:since|in)\s+childhood\b", text_lower):
                context.onset_age = 5
            elif re.search(r"\b(?:since|in)\s+infancy\b", text_lower):
                context.onset_age = 1
            else:
                onset_match = re.search(r"\b(?:started|onset|since)\s+(?:at\s+)?age\s+(\d{1,3})\b", text_lower)
                if onset_match:
                    try:
                        context.onset_age = int(onset_match.group(1))
                    except ValueError:
                        pass

        # Extract Progression if not provided
        if context.progression is None:
            if re.search(r"\b(progressive|worsening|getting worse|deteriorating)\b", text_lower):
                context.progression = "PROGRESSIVE"
            elif re.search(r"\b(stable|unchanged)\b", text_lower):
                context.progression = "STABLE"
            elif re.search(r"\b(recurrent|episodic|intermittent)\b", text_lower):
                context.progression = "RECURRENT"

        # Extract Family History if not provided
        if context.family_history is None:
            fam_match = re.search(r"\b(?:family history of|father had|mother had|uncle had|brother had|sister had|hereditary)\b[^.!\n]*", text_lower)
            if fam_match:
                context.family_history = fam_match.group(0).strip()

        return context
