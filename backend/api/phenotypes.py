from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional
from backend.models.phenotype import PhenotypeNormalizeRequest, PhenotypeNormalizeResponse
from backend.phenotype.normalizer import PhenotypeNormalizer

router = APIRouter(prefix="/api/v1/phenotypes", tags=["phenotypes"])

# Global singleton normalizer instance
_normalizer_instance: Optional[PhenotypeNormalizer] = None


def get_normalizer() -> PhenotypeNormalizer:
    global _normalizer_instance
    if _normalizer_instance is None:
        _normalizer_instance = PhenotypeNormalizer(use_embeddings=True)
    return _normalizer_instance


@router.post("/normalize", response_model=PhenotypeNormalizeResponse, summary="Normalize patient narrative into standardized HPO concepts")
def normalize_phenotypes(request: PhenotypeNormalizeRequest, normalizer: PhenotypeNormalizer = Depends(get_normalizer)):
    """
    Parses a patient natural-language symptom description, extracts clinical concepts,
    handles negations, extracts demographics/context, and maps concepts to standardized HPO terms.
    """
    try:
        response = normalizer.normalize_text(text=request.text, demographics=request.demographics)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Phenotype normalization pipeline error: {str(e)}")


@router.get("/{hpo_id}", summary="Lookup HPO concept metadata by HPO ID")
def get_hpo_term(hpo_id: str, normalizer: PhenotypeNormalizer = Depends(get_normalizer)):
    """
    Returns term label, definition, synonyms, hierarchy, and Information Content for a given HPO ID.
    """
    term = normalizer.hpo_loader.get_term(hpo_id)
    if not term:
        raise HTTPException(status_code=404, detail=f"HPO term '{hpo_id}' not found.")
    return term.to_dict()
