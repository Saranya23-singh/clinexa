from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class PhenotypeStatus(str, Enum):
    NORMALIZED = "NORMALIZED"
    UNRESOLVED = "UNRESOLVED"


class AssertionStatus(str, Enum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"  # Negated in narrative
    UNCERTAIN = "UNCERTAIN"


class MatchingMethod(str, Enum):
    EXACT_NAME = "EXACT_NAME"
    EXACT_SYNONYM = "EXACT_SYNONYM"
    RELATED_SYNONYM = "RELATED_SYNONYM"
    SEMANTIC_EMBEDDING = "SEMANTIC_EMBEDDING"
    SUBSTRING = "SUBSTRING"
    UNRESOLVED = "UNRESOLVED"


class SpecificityCategory(str, Enum):
    COMMON_NONSPECIFIC = "COMMON_NONSPECIFIC"
    MODERATE = "MODERATE"
    HIGHLY_SPECIFIC = "HIGHLY_SPECIFIC"


class DemographicsInput(BaseModel):
    age: Optional[int] = Field(None, ge=0, le=120, description="Patient age in years")
    sex: Optional[str] = Field(None, description="Patient biological sex (MALE, FEMALE, OTHER)")
    onset_age: Optional[int] = Field(None, ge=0, le=120, description="Age at onset in years")
    duration_months: Optional[int] = Field(None, ge=0, description="Duration of symptoms in months")
    progression: Optional[str] = Field(None, description="Progression pattern (STABLE, PROGRESSIVE, RECURRENT)")
    severity: Optional[str] = Field(None, description="Severity (MILD, MODERATE, SEVERE)")
    family_history: Optional[str] = Field(None, description="Family history narrative or notes")

    @field_validator("age", "onset_age", "duration_months", mode="before")
    @classmethod
    def empty_str_to_none_int(cls, v):
        if v == "" or v is None:
            return None
        try:
            val = int(v)
            return val
        except (ValueError, TypeError):
            return None

    @field_validator("sex", "progression", "severity", "family_history", mode="before")
    @classmethod
    def empty_str_to_none_str(cls, v):
        if v == "" or v is None:
            return None
        return str(v)


class NormalizedPhenotype(BaseModel):
    original_phrase: str = Field(..., description="Original patient phrase or extracted clinical entity")
    hpo_id: Optional[str] = Field(None, description="Standardized HPO concept identifier (e.g. HP:0002353)")
    hpo_term: Optional[str] = Field(None, description="Standardized HPO term label")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Normalization confidence score")
    match_method: MatchingMethod = Field(..., description="Method used to achieve match")
    status: PhenotypeStatus = Field(..., description="Normalization status (NORMALIZED or UNRESOLVED)")
    assertion: AssertionStatus = Field(AssertionStatus.PRESENT, description="Assertion status (PRESENT or ABSENT/negated)")
    information_content: float = Field(0.0, ge=0.0, description="Phenotype Information Content (IC) / specificity score")
    specificity_category: SpecificityCategory = Field(SpecificityCategory.COMMON_NONSPECIFIC, description="Specificity categorization")


class PhenotypeNormalizeRequest(BaseModel):
    text: str = Field(..., min_length=3, description="Patient natural-language symptom narrative")
    demographics: Optional[DemographicsInput] = Field(None, description="Optional patient context & demographics")


class PhenotypeNormalizeResponse(BaseModel):
    phenotypes: List[NormalizedPhenotype] = Field(default_factory=list, description="Extracted and normalized phenotypes")
    unresolved_phrases: List[str] = Field(default_factory=list, description="Phrases that could not be mapped to HPO")
    patient_context: DemographicsInput = Field(default_factory=DemographicsInput, description="Extracted or provided patient context")
    summary: str = Field(..., description="Human-readable pipeline processing summary")
