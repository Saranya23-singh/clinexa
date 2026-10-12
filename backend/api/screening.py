import logging
from fastapi import APIRouter, HTTPException, Depends
from typing import Optional, List
from pydantic import BaseModel, Field
from backend.models.screening import ScreeningRequest, ScreeningResponse
from backend.models.questionnaire import (
    StructuredQuestionnaire,
    ClarifyingQuestion,
    ClarifyingResponse
)
from backend.models.observation import DemographicsInput
from backend.ranking.screening_engine import RareDiseaseScreeningEngine
from backend.nlp.clarifying_engine import ClarifyingQuestionEngine
from backend.nlp.clinical_analyzer import ClinicalNLPAnalyzer

logger = logging.getLogger("clinexa.api.screening")

router = APIRouter(prefix="/api/v1", tags=["screening"])

_screening_engine_instance: Optional[RareDiseaseScreeningEngine] = None
_clarifying_engine_instance: Optional[ClarifyingQuestionEngine] = None


def get_screening_engine() -> RareDiseaseScreeningEngine:
    global _screening_engine_instance
    if _screening_engine_instance is None:
        _screening_engine_instance = RareDiseaseScreeningEngine.get_instance()
    return _screening_engine_instance


def get_clarifying_engine() -> ClarifyingQuestionEngine:
    global _clarifying_engine_instance
    if _clarifying_engine_instance is None:
        _clarifying_engine_instance = ClarifyingQuestionEngine()
    return _clarifying_engine_instance


class ClarifyingQuestionsRequest(BaseModel):
    text: Optional[str] = Field(None, description="Patient clinical narrative")
    narrative: Optional[str] = Field(None, description="Patient clinical narrative alias")
    demographics: Optional[DemographicsInput] = Field(None, description="Optional demographics")
    questionnaires: Optional[StructuredQuestionnaire] = Field(None, description="Structured questionnaire answers")
    already_answered_ids: List[str] = Field(default_factory=list, description="IDs of already answered questions")

    def get_text(self) -> str:
        return (self.text or self.narrative or "").strip()


@router.post("/screen", response_model=ScreeningResponse, summary="Perform clinical screening on patient narrative and questionnaires")
def screen_patient_narrative(
    request: ScreeningRequest,
    engine: RareDiseaseScreeningEngine = Depends(get_screening_engine)
):
    """
    Executes full Clinexa Screening Pipeline:
    1. Clinical NLP (sentence segmentation, negation, family history, temporal context)
    2. Structured Questionnaire details integration (Duration, Progression, Body Area, Family History)
    3. Curated Common Differential Considerations matching
    4. Deterministic Orphanet Rare-Disease Candidate Ranking
    5. Calibrated Rejection/Abstention Decision Calibration
    6. Doctor Consultation Preparation & Red-Flag Warnings
    """
    try:
        response = engine.screen(
            text=request.text,
            user_demographics=request.demographics,
            questionnaires=request.questionnaires,
            clarifying_responses=request.clarifying_responses
        )
        return response
    except Exception as e:
        logger.error(f"Screening execution failure: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Clinical screening engine processing error: {str(e)}")


@router.post("/clarifying-questions", response_model=List[ClarifyingQuestion], summary="Generate adaptive clinical clarifying questions")
def get_clarifying_questions(
    request: ClarifyingQuestionsRequest,
    engine: RareDiseaseScreeningEngine = Depends(get_screening_engine),
    clarifying_engine: ClarifyingQuestionEngine = Depends(get_clarifying_engine)
):
    """
    Analyzes patient narrative and structured questionnaire data, identifies information gaps,
    and returns relevant, non-repetitive follow-up clarifying questions.
    """
    try:
        clinical_text = request.get_text()
        nlp_res = engine.nlp_analyzer.analyze(text=clinical_text, user_demographics=request.demographics)
        questions = clarifying_engine.select_questions(
            observations=nlp_res.observations,
            questionnaires=request.questionnaires,
            already_answered_ids=set(request.already_answered_ids),
            max_questions=4
        )
        return questions
    except Exception as e:
        logger.error(f"Clarifying questions selection failure: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate clarifying questions: {str(e)}")
