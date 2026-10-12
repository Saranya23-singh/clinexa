from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from backend.models.screening import ScreeningRequest, ScreeningResponse
from backend.ranking.screening_engine import RareDiseaseScreeningEngine

router = APIRouter(prefix="/api/v1", tags=["screening"])

_screening_engine_instance: Optional[RareDiseaseScreeningEngine] = None


def get_screening_engine() -> RareDiseaseScreeningEngine:
    global _screening_engine_instance
    if _screening_engine_instance is None:
        _screening_engine_instance = RareDiseaseScreeningEngine.get_instance()
    return _screening_engine_instance


@router.post("/screen", response_model=ScreeningResponse, summary="Perform rare-disease screening on patient narrative")
def screen_patient_narrative(request: ScreeningRequest, engine: RareDiseaseScreeningEngine = Depends(get_screening_engine)):
    """
    Executes full Clinexa Rare-Disease Screening Pipeline:
    1. Clinical NLP (sentence segmentation, negation, family history, temporal context)
    2. HPO Normalization (Exact, Synonym, Embedding similarity)
    3. Phenotype Specificity & Information Content Weighting
    4. Deterministic Candidate Disease Ranking & Negative Evidence Penalization
    5. Rejection & Abstention Calibration (Returns NO_SIGNIFICANT_RARE_DISEASE_PATTERN, INSUFFICIENT_EVIDENCE, or POTENTIAL_RARE_DISEASE_PATTERN)
    """
    try:
        response = engine.screen(text=request.text, user_demographics=request.demographics)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Rare-disease screening engine processing error: {str(e)}")
