from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from backend.models.observation import NLPAnalyzeRequest, NLPAnalyzeResponse
from backend.nlp.clinical_analyzer import ClinicalNLPAnalyzer

router = APIRouter(prefix="/api/v1/nlp", tags=["nlp"])

_analyzer_instance: Optional[ClinicalNLPAnalyzer] = None


def get_analyzer() -> ClinicalNLPAnalyzer:
    global _analyzer_instance
    if _analyzer_instance is None:
        _analyzer_instance = ClinicalNLPAnalyzer()
    return _analyzer_instance


@router.post("/analyze", response_model=NLPAnalyzeResponse, summary="Analyze patient narrative into structured clinical observations")
def analyze_clinical_nlp(request: NLPAnalyzeRequest, analyzer: ClinicalNLPAnalyzer = Depends(get_analyzer)):
    """
    Parses natural-language clinical text to extract structured clinical observations:
    - Status: PRESENT, ABSENT (negated), HISTORICAL, FAMILY_HISTORY, UNRESOLVED
    - Context: Anatomical body site, relative, temporal duration/onset, progression, severity
    - Standardized HPO mapping & Information Content
    """
    try:
        response = analyzer.analyze(text=request.text, user_demographics=request.demographics)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Clinical NLP processing error: {str(e)}")
