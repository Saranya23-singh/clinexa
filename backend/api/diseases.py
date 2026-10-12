from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Optional
from backend.models.disease import DiseaseRecord, PhenotypeAssociation, DiseaseSearchResponse
from backend.ranking.knowledge_base import DiseaseKnowledgeBase

router = APIRouter(prefix="/api/v1/diseases", tags=["diseases"])

_kb_instance: Optional[DiseaseKnowledgeBase] = None


def get_kb() -> DiseaseKnowledgeBase:
    global _kb_instance
    if _kb_instance is None:
        _kb_instance = DiseaseKnowledgeBase.get_instance()
    return _kb_instance


@router.get("/search", response_model=DiseaseSearchResponse, summary="Search rare diseases by name")
def search_diseases(q: str = Query(..., min_length=2, description="Search query string"), limit: int = Query(20, ge=1, le=100), kb: DiseaseKnowledgeBase = Depends(get_kb)):
    """
    Searches rare diseases in the knowledge base matching the query string.
    """
    results = kb.search_diseases_by_name(query=q, limit=limit)
    return DiseaseSearchResponse(
        query=q,
        total_results=len(results),
        results=results
    )


@router.get("/{disease_id}", response_model=DiseaseRecord, summary="Lookup detailed disease record by ID")
def get_disease(disease_id: str, kb: DiseaseKnowledgeBase = Depends(get_kb)):
    """
    Returns full rare disease metadata, phenotype annotations, and associated genes.
    Format: ORPHA:586, OMIM:619340, etc.
    """
    disease = kb.get_disease_by_id(disease_id)
    if not disease:
        raise HTTPException(status_code=404, detail=f"Disease '{disease_id}' not found in knowledge base.")
    return disease


@router.get("/{disease_id}/phenotypes", response_model=List[PhenotypeAssociation], summary="Get HPO phenotypes associated with a disease")
def get_disease_phenotypes(disease_id: str, kb: DiseaseKnowledgeBase = Depends(get_kb)):
    """
    Returns the list of HPO phenotype associations for a specific disease.
    """
    disease = kb.get_disease_by_id(disease_id)
    if not disease:
        raise HTTPException(status_code=404, detail=f"Disease '{disease_id}' not found.")
    return disease.phenotypes


@router.get("/by-hpo/{hpo_id}", response_model=List[DiseaseRecord], summary="Get rare diseases associated with an HPO phenotype ID")
def get_diseases_by_hpo(hpo_id: str, limit: int = Query(50, ge=1, le=200), kb: DiseaseKnowledgeBase = Depends(get_kb)):
    """
    Returns all rare diseases that have been annotated with the specified HPO phenotype ID.
    """
    diseases = kb.get_diseases_for_hpo_id(hpo_id)
    return diseases[:limit]
