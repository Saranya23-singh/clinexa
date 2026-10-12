from enum import Enum
from typing import List, Optional, Dict, Any, Union
from pydantic import BaseModel, Field


# ==========================================
# 1. Structured Detail Questionnaires (Part 1)
# ==========================================

class OnsetTiming(str, Enum):
    SUDDEN = "SUDDEN"
    GRADUAL = "GRADUAL"
    SINCE_CHILDHOOD = "SINCE_CHILDHOOD"
    UNKNOWN = "UNKNOWN"


class SymptomPattern(str, Enum):
    CONSTANT = "CONSTANT"
    INTERMITTENT = "INTERMITTENT"
    EPISODIC = "EPISODIC"
    FLUCTUATING = "FLUCTUATING"
    UNKNOWN = "UNKNOWN"


class ProgressionTrajectory(str, Enum):
    IMPROVING = "IMPROVING"
    UNCHANGED = "UNCHANGED"
    FLUCTUATING = "FLUCTUATING"
    WORSENING = "WORSENING"
    UNKNOWN = "UNKNOWN"


class LateralityOption(str, Enum):
    LEFT = "LEFT"
    RIGHT = "RIGHT"
    BILATERAL = "BILATERAL"
    MIDLINE = "MIDLINE"
    NOT_APPLICABLE = "NOT_APPLICABLE"
    UNKNOWN = "UNKNOWN"


class FamilyHistoryStatus(str, Enum):
    YES = "YES"
    NO_KNOWN = "NO_KNOWN"
    UNKNOWN = "UNKNOWN"
    PREFER_NOT_TO_ANSWER = "PREFER_NOT_TO_ANSWER"


# Questionnaire A: Duration and Onset
class DurationOnsetDetail(BaseModel):
    onset_timing: Optional[str] = Field(None, description="Sudden vs gradual onset or approximate timeframe")
    onset_pattern: Optional[str] = Field(None, description="Sudden or gradual")
    approximate_onset: Optional[str] = Field(None, description="Approximate date or age when symptom began")
    duration_value: Optional[Union[int, float, str]] = Field(None, description="Numeric duration magnitude")
    duration_unit: Optional[str] = Field("months", description="days, weeks, months, or years")
    temporal_pattern: Optional[str] = Field(None, description="Constant vs intermittent vs episodic")
    pattern: Optional[str] = Field(None, description="Constant vs intermittent")
    frequency: Optional[str] = Field(None, description="How often symptom occurs (e.g. daily, weekly)")
    episode_duration: Optional[str] = Field(None, description="How long episodes last (e.g. seconds, hours)")
    duration_change: Optional[str] = Field(None, description="Whether duration or frequency has changed")
    has_changed_over_time: Optional[str] = Field(None, description="Whether duration or frequency has changed")
    notes: Optional[str] = Field(None, description="Optional free-text details")


# Questionnaire B: Progression
class ProgressionDetail(BaseModel):
    trajectory: Optional[str] = Field(None, description="Improving, stable, fluctuating, or worsening")
    worsening_pace: Optional[str] = Field(None, description="Sudden vs gradual worsening")
    episodic: Optional[str] = Field(None, description="Whether symptoms occur in discrete episodes")
    symptom_free_periods: Optional[str] = Field(None, description="Whether symptom-free intervals occur")
    has_symptom_free_periods: Optional[str] = Field(None, description="Whether symptom-free intervals occur")
    triggers: Optional[Union[str, List[str]]] = Field(None, description="Triggers or aggravating factors")
    aggravating_factors: Optional[Union[str, List[str]]] = Field(default_factory=list, description="Triggers or things that make it worse")
    relieving_factors: Optional[Union[str, List[str]]] = Field(None, description="Things that make it better")
    associated_symptoms: Optional[Union[str, List[str]]] = Field(None, description="Accompanying symptoms")
    daily_interference: Optional[str] = Field(None, description="Impact on daily activities (none, mild, moderate, severe)")
    notes: Optional[str] = Field(None, description="Optional free-text details")


# Questionnaire C: Affected Body Area
class BodyAreaDetail(BaseModel):
    areas: Optional[List[str]] = Field(default_factory=list, description="Selected anatomical regions")
    body_areas: Optional[List[str]] = Field(default_factory=list, description="Selected anatomical regions")
    laterality: Optional[str] = Field(None, description="Left, right, both sides, or midline")
    distribution: Optional[str] = Field(None, description="Localized, widespread, or generalized")
    spread_pattern: Optional[str] = Field(None, description="Localized, widespread, or radiating")
    radiation: Optional[str] = Field(None, description="Yes or No radiating")
    radiation_target: Optional[str] = Field(None, description="Target region if pain/symptom radiates")
    location_precision: Optional[str] = Field(None, description="Exact point vs approximate area")
    notes: Optional[str] = Field(None, description="Optional free-text details")

    def get_areas(self) -> List[str]:
        return self.areas or self.body_areas or []


# Questionnaire D: Family History
class FamilyHistoryDetail(BaseModel):
    has_relative: Optional[str] = Field(None, description="Yes, No known family history, Unknown, Prefer not to answer")
    status: Optional[str] = Field(None, description="Whether biological relatives had similar issues")
    relative_relation: Optional[str] = Field(None, description="Specific relative relationship (e.g. father, mother)")
    relatives_affected: Optional[Union[str, List[str]]] = Field(default_factory=list, description="Specific relatives")
    relative_onset_age: Optional[str] = Field(None, description="Relative's age at symptom onset")
    approximate_relative_onset_age: Optional[str] = Field(None, description="Relative's age at symptom onset")
    known_diagnosis: Optional[str] = Field(None, description="Known diagnosis in family if any")
    known_family_diagnosis: Optional[str] = Field(None, description="Known diagnosis in family if any")
    confirmation_status: Optional[str] = Field(None, description="Confirmed vs reported vs uncertain")
    certainty: Optional[str] = Field(None, description="Confirmed vs suspected vs uncertain")
    explanation: Optional[str] = Field(None, description="Optional explanation")
    notes: Optional[str] = Field(None, description="Optional free-text explanation")


# Full Structured Questionnaire Container
class StructuredQuestionnaire(BaseModel):
    duration: Optional[DurationOnsetDetail] = None
    duration_onset: Optional[DurationOnsetDetail] = None
    progression: Optional[ProgressionDetail] = None
    body_area: Optional[BodyAreaDetail] = None
    family_history: Optional[FamilyHistoryDetail] = None

    def get_duration(self) -> Optional[DurationOnsetDetail]:
        return self.duration or self.duration_onset

    def get_progression(self) -> Optional[ProgressionDetail]:
        return self.progression

    def get_body_area(self) -> Optional[BodyAreaDetail]:
        return self.body_area

    def get_family_history(self) -> Optional[FamilyHistoryDetail]:
        return self.family_history


# ==========================================
# 2. Intelligent Clarifying Questions (Part 3)
# ==========================================

class QuestionCategory(str, Enum):
    PAIN = "PAIN"
    WEAKNESS = "WEAKNESS"
    HEADACHE = "HEADACHE"
    SKIN = "SKIN"
    NEUROLOGICAL = "NEUROLOGICAL"
    SYSTEMIC = "SYSTEMIC"
    TEMPORAL = "TEMPORAL"


class ClarifyingQuestion(BaseModel):
    id: str = Field(..., description="Unique question identifier")
    category: str = Field(..., description="Clinical question category")
    prompt: Optional[str] = Field(None, description="User-facing question prompt")
    question_text: Optional[str] = Field(None, description="User-facing question prompt")
    explanation: Optional[str] = Field(None, description="Why this helps clarify the clinical picture")
    rationale: Optional[str] = Field(None, description="Why this helps clarify the clinical picture")
    question_type: str = Field("single_select", description="single_select, multi_select, or text")
    options: List[str] = Field(default_factory=list, description="Selectable response options")
    target_phenotype: Optional[str] = Field(None, description="Associated HPO term or clinical feature")
    is_optional: bool = Field(True, description="Whether user can skip this question")

    def model_post_init(self, __context: Any) -> None:
        if not self.prompt and self.question_text:
            self.prompt = self.question_text
        if not self.question_text and self.prompt:
            self.question_text = self.prompt
        if not self.explanation and self.rationale:
            self.explanation = self.rationale
        if not self.rationale and self.explanation:
            self.rationale = self.explanation


class ClarifyingResponse(BaseModel):
    question_id: str = Field(..., description="ID of question being answered")
    category: Optional[str] = Field(None, description="Category of question")
    answer_value: Optional[str] = Field(None, description="Primary answer string")
    selected_options: List[str] = Field(default_factory=list, description="Options chosen by user")
    text_answer: Optional[str] = Field(None, description="Free text reply if applicable")
    details: Optional[str] = Field(None, description="Additional user details")
    answer_type: Optional[str] = Field("positive", description="positive, unspecified, or skipped")
    skipped: bool = Field(False, description="Whether question was explicitly skipped")


# ==========================================
# 3. Common Differential Considerations (Part 4)
# ==========================================

class CommonDifferentialCandidate(BaseModel):
    condition_id: str = Field(..., description="Identifier (e.g. CD-001)")
    name: str = Field(..., description="Common condition name")
    category: str = Field(..., description="Clinical specialty / category")
    plain_description: str = Field(..., description="Plain-language summary of condition")
    relevance_rationale: str = Field(..., description="Why this condition is plausible for the symptom pattern")
    supporting_findings: List[str] = Field(default_factory=list, description="Reported findings that support this consideration")
    missing_or_contradicting_findings: List[str] = Field(default_factory=list, description="Key features not reported or contradictory")
    missing_or_contradictory_findings: Optional[List[str]] = Field(None, description="Key features not reported or contradictory")
    source_reference: str = Field(..., description="Trustworthy medical source citation (e.g. AAFP, NICE, StatPearls)")
    recommended_clinical_evaluation: Optional[str] = Field(None, description="Standard primary care diagnostic evaluation guidance")
    suggested_evaluation: Optional[str] = Field(None, description="Standard primary care diagnostic evaluation guidance")
    is_common: bool = Field(True, description="Flag designating this as a common differential consideration")

    def model_post_init(self, __context: Any) -> None:
        if not self.suggested_evaluation and self.recommended_clinical_evaluation:
            self.suggested_evaluation = self.recommended_clinical_evaluation
        if not self.recommended_clinical_evaluation and self.suggested_evaluation:
            self.recommended_clinical_evaluation = self.suggested_evaluation
        if not self.missing_or_contradictory_findings and self.missing_or_contradicting_findings:
            self.missing_or_contradictory_findings = self.missing_or_contradicting_findings
        if not self.missing_or_contradicting_findings and self.missing_or_contradictory_findings:
            self.missing_or_contradicting_findings = self.missing_or_contradictory_findings


# ==========================================
# 4. Doctor Preparation Models (Part 5)
# ==========================================

class DoctorPreparationSummary(BaseModel):
    symptom_summary: str = Field(..., description="Concise, factual, medical-appointment ready symptom summary")
    primary_symptoms: List[str] = Field(default_factory=list, description="Core symptoms identified")
    timeline_and_course: Optional[str] = Field(None, description="Onset, duration, and progression narrative")
    anatomical_distribution: Optional[str] = Field(None, description="Affected areas and laterality")
    aggravating_and_relieving: Optional[str] = Field(None, description="Triggers and easing factors")
    relevant_history: Optional[str] = Field(None, description="Relevant family and background context")
    unresolved_gaps: List[str] = Field(default_factory=list, description="Information that remains unknown")
    missing_information: List[str] = Field(default_factory=list, description="Information that remains unknown")
    
    # Checklists
    checklist_for_doctor: List[str] = Field(default_factory=list, description="Personalized checklist of what to tell the doctor")
    key_history_points: List[str] = Field(default_factory=list, description="Personalized checklist of what to tell the doctor")
    questions_to_ask_doctor: List[str] = Field(default_factory=list, description="Personalized questions to ask the doctor")
    questions_for_doctor: List[str] = Field(default_factory=list, description="Personalized questions to ask the doctor")
    red_flags: List[str] = Field(default_factory=list, description="Warning signs requiring prompt or urgent medical evaluation")

    def model_post_init(self, __context: Any) -> None:
        if not self.questions_for_doctor and self.questions_to_ask_doctor:
            self.questions_for_doctor = self.questions_to_ask_doctor
        if not self.questions_to_ask_doctor and self.questions_for_doctor:
            self.questions_to_ask_doctor = self.questions_for_doctor
        if not self.missing_information and self.unresolved_gaps:
            self.missing_information = self.unresolved_gaps
        if not self.unresolved_gaps and self.missing_information:
            self.unresolved_gaps = self.missing_information
        if not self.key_history_points and self.checklist_for_doctor:
            self.key_history_points = self.checklist_for_doctor
        if not self.checklist_for_doctor and self.key_history_points:
            self.checklist_for_doctor = self.key_history_points
