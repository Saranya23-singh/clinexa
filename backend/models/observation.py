from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field
from backend.models.phenotype import SpecificityCategory, DemographicsInput


class ObservationStatus(str, Enum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"                # Explicitly negated in text
    HISTORICAL = "HISTORICAL"        # Past symptom, no longer active
    FAMILY_HISTORY = "FAMILY_HISTORY"# Symptom in relative, not patient
    UNRESOLVED = "UNRESOLVED"        # Phrase extracted but could not be mapped to HPO


class ProgressionType(str, Enum):
    PROGRESSIVE = "PROGRESSIVE"
    STABLE = "STABLE"
    INTERMITTENT = "INTERMITTENT"
    EPISODIC = "EPISODIC"
    IMPROVING = "IMPROVING"
    UNKNOWN = "UNKNOWN"


class SeverityType(str, Enum):
    MILD = "MILD"
    MODERATE = "MODERATE"
    SEVERE = "SEVERE"
    DEBILITATING = "DEBILITATING"
    UNKNOWN = "UNKNOWN"


class ClinicalObservation(BaseModel):
    original_text: str = Field(..., description="Original patient phrase or clause extracted from narrative")
    hpo_id: Optional[str] = Field(None, description="Standardized HPO ID (e.g. HP:0001324) if resolved")
    hpo_term: Optional[str] = Field(None, description="Standardized HPO term label")
    status: ObservationStatus = Field(ObservationStatus.PRESENT, description="Observation status")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score of observation and mapping")
    body_site: Optional[str] = Field(None, description="Anatomical location if explicitly specified (e.g. legs, hands)")
    relative: Optional[str] = Field(None, description="Relative specified for family history (e.g. mother, father)")
    temporal_expression: Optional[str] = Field(None, description="Raw temporal expression (e.g. for two years, since childhood)")
    duration_months: Optional[int] = Field(None, description="Parsed duration in months if applicable")
    onset_age: Optional[int] = Field(None, description="Age at onset in years if specified")
    progression: ProgressionType = Field(ProgressionType.UNKNOWN, description="Progression pattern")
    severity: SeverityType = Field(SeverityType.UNKNOWN, description="Symptom severity")
    information_content: float = Field(0.0, ge=0.0, description="Phenotype Information Content / specificity metric")
    specificity_category: SpecificityCategory = Field(SpecificityCategory.COMMON_NONSPECIFIC, description="Specificity categorization")
    source_sentence: str = Field("", description="Surrounding sentence context")


class NLPAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=3, description="Patient natural-language narrative")
    demographics: Optional[DemographicsInput] = Field(None, description="Optional patient demographics")


class NLPAnalyzeResponse(BaseModel):
    observations: List[ClinicalObservation] = Field(default_factory=list, description="Extracted clinical observations")
    unresolved_phrases: List[str] = Field(default_factory=list, description="Phrases that could not be mapped to HPO")
    patient_context: DemographicsInput = Field(default_factory=DemographicsInput, description="Extracted patient demographics & context")
    summary: str = Field(..., description="Pipeline execution summary")
