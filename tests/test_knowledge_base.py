import pytest
from backend.ranking.knowledge_base import DiseaseKnowledgeBase


def test_knowledge_base_singleton_and_queries():
    kb = DiseaseKnowledgeBase.get_instance()
    assert kb.is_loaded is True
    assert len(kb.diseases) > 1000

    # Get by ID
    disease = kb.get_disease_by_id("ORPHA:58")
    assert disease is not None
    assert "Alexander disease" in disease.name

    # Search by name
    results = kb.search_diseases_by_name("Fabry")
    assert len(results) >= 1
    assert any("Fabry" in d.name for d in results)

    # Get phenotypes for disease
    phenotypes = kb.get_phenotypes_for_disease("ORPHA:58")
    assert isinstance(phenotypes, list)

    # Get diseases for HPO ID
    # HP:0001337 is Tremor
    diseases_with_tremor = kb.get_diseases_for_hpo_id("HP:0001337")
    assert isinstance(diseases_with_tremor, list)


def test_knowledge_base_validation_report():
    kb = DiseaseKnowledgeBase.get_instance()
    report = kb.generate_validation_report()
    assert report["total_diseases_ingested"] > 1000
    assert report["total_phenotype_associations"] > 10000
    assert report["coverage_percentage"] > 0.0
