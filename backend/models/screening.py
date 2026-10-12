from enum import Enum
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field
from backend.models.observation import ClinicalObservation, DemographicsInput
from backend.models.disease import FrequencyCategory


class ScreeningStatus(str, Enum):
    NO_SIGNIFICANT_RARE_DISEASE_PATTERN = "NO_SIGNIFICANT_RARE_DISEASE_PATTERN" # Green: Low/common symptom signal
    INSUFFICIENT_EVIDENCE = "INSUFFICIENT_EVIDENCE"                             # Yellow: Ambiguous/partial signal
    POTENTIAL_RARE_DISEASE_PATTERN = "POTENTIAL_RARE_DISEASE_PATTERN"           # Red: Strong multi-phenotype alignment


class SupportingPhenotype(BaseModel):
    hpo_id: str = Field(..., description="HPO concept ID (e.g. HP:0001324)")
    hpo_term: str = Field(..., description="HPO term label")
    ic_weight: float = Field(..., description="Information Content / Specificity weight")
    frequency_category: FrequencyCategory = Field(FrequencyCategory.UNKNOWN, description="Orphanet phenotype frequency")
    frequency_percentage: Optional[float] = Field(None, description="Phenotype frequency percentage if available")


class ContradictingPhenotype(BaseModel):
    hpo_id: str = Field(..., description="HPO concept ID of explicitly absent phenotype")
    hpo_term: str = Field(..., description="HPO term label")
    ic_weight: float = Field(..., description="Information Content weight")
    frequency_category: FrequencyCategory = Field(FrequencyCategory.UNKNOWN, description="Orphanet phenotype frequency in disease")
    penalty_contribution: float = Field(..., description="Score penalty deducted")


class UnreportedPhenotype(BaseModel):
    hpo_id: str = Field(..., description="Important disease phenotype not mentioned by patient")
    hpo_term: str = Field(..., description="HPO term label")
    frequency_category: FrequencyCategory = Field(FrequencyCategory.UNKNOWN, description="Orphanet phenotype frequency")


class DiseaseCandidate(BaseModel):
    disease_id: str = Field(..., description="Canonical disease identifier (e.g. ORPHA:586)")
    name: str = Field(..., description="Primary disease name")
    orpha_code: Optional[int] = Field(None, description="Numeric OrphaCode")
    omim_id: Optional[str] = Field(None, description="OMIM ID if mapped")
    mondo_id: Optional[str] = Field(None, description="MONDO ID if mapped")
    screening_score: float = Field(..., ge=0.0, description="Calibrated net screening compatibility score")
    raw_weighted_score: float = Field(..., ge=0.0, description="Raw positive weighted phenotype score")
    coverage: float = Field(..., ge=0.0, le=1.0, description="Phenotype coverage ratio (matched IC / total patient IC)")
    matched_phenotype_count: int = Field(..., ge=0, description="Number of matched PRESENT phenotypes")
    total_disease_phenotype_count: int = Field(..., ge=0, description="Total annotated phenotypes for disease")
    supporting_phenotypes: List[SupportingPhenotype] = Field(default_factory=list, description="Matched supporting phenotypes")
    contradicting_phenotypes: List[ContradictingPhenotype] = Field(default_factory=list, description="Contradicting explicitly absent phenotypes")
    unreported_important_phenotypes: List[UnreportedPhenotype] = Field(default_factory=list, description="Top unreported characteristic phenotypes")
    onset_compatibility: str = Field("Compatible", description="Age of onset compatibility assessment")
    evidence_rationale: str = Field(..., description="Transparent explainability summary")


class EvidenceSummary(BaseModel):
    total_patient_observations: int = Field(0, description="Total extracted clinical observations")
    active_present_phenotypes: int = Field(0, description="Count of PRESENT patient phenotypes")
    absent_negated_phenotypes: int = Field(0, description="Count of explicitly ABSENT phenotypes")
    family_history_phenotypes: int = Field(0, description="Count of FAMILY_HISTORY phenotypes")
    historical_phenotypes: int = Field(0, description="Count of HISTORICAL phenotypes")
    total_patient_ic: float = Field(0.0, ge=0.0, description="Total Information Content of patient PRESENT phenotypes")
    max_candidate_score: float = Field(0.0, ge=0.0, description="Screening score of Top-1 candidate")
    candidate_retrieval_count: int = Field(0, description="Total candidate diseases evaluated")


from backend.models.questionnaire import (
    StructuredQuestionnaire,
    ClarifyingResponse,
    CommonDifferentialCandidate,
    DoctorPreparationSummary
)


from pydantic import BaseModel, Field, model_validator


class ScreeningRequest(BaseModel):
    text: Optional[str] = Field(None, description="Patient natural-language narrative")
    narrative: Optional[str] = Field(None, description="Alternative field for narrative")
    demographics: Optional[DemographicsInput] = Field(None, description="Optional patient demographics (age, sex)")
    questionnaires: Optional[StructuredQuestionnaire] = Field(None, description="Structured clinical detail questionnaire responses")
    clarifying_responses: Optional[List[ClarifyingResponse]] = Field(default_factory=list, description="Responses to clarifying follow-up questions")

    @model_validator(mode='before')
    @classmethod
    def resolve_text_or_narrative(cls, data: Any) -> Any:
        if isinstance(data, dict):
            narrative = data.get("narrative") or data.get("text")
            if narrative:
                data["text"] = narrative
                data["narrative"] = narrative
            elif "text" not in data or not data["text"]:
                raise ValueError("Either 'text' or 'narrative' must be provided (min length 3 characters)")
        return data


class ScreeningResponse(BaseModel):
    screening_status: ScreeningStatus = Field(..., description="Three-tier screening decision outcome")
    status_message: str = Field(..., description="Human-readable decision summary")
    status_reason: Optional[str] = Field(None, description="Clinical reasoning explanation of decision")
    common_differentials: List[CommonDifferentialCandidate] = Field(default_factory=list, description="Curated evidence-supported common differential considerations")
    candidates: List[DiseaseCandidate] = Field(default_factory=list, description="Ranked rare disease candidates from Orphanet")
    evidence_summary: EvidenceSummary = Field(..., description="Quantitative evidence summary")
    patient_observations: List[ClinicalObservation] = Field(default_factory=list, description="Parsed clinical observations from NLP")
    doctor_preparation: Optional[DoctorPreparationSummary] = Field(None, description="Doctor-ready symptom summary and consultation checklist")
    limitations: List[str] = Field(default_factory=list, description="Engine limitations and caveats")
    disclaimer: str = Field(
        "CLINEXA is an academic research prototype for rare-disease screening support. "
        "It does NOT establish a medical diagnosis or replace evaluation by a qualified healthcare professional.",
        description="Clinical screening disclaimer"
    )

