import pytest
from backend.phenotype.orphanet_loader import OrphanetLoader, FrequencyCategory


def test_orphanet_loader_ingestion():
    loader = OrphanetLoader()
    diseases = loader.load_all()

    assert len(diseases) > 1000
    assert loader.valid_hpo_mappings > 10000
    assert loader.invalid_hpo_mappings >= 0


def test_disease_record_structure():
    loader = OrphanetLoader()
    diseases = loader.load_all()

    # Multiple sulfatase deficiency (ORPHA:585)
    msd = loader.diseases_by_orpha.get(585)
    assert msd is not None
    assert msd.disease_id == "ORPHA:585"
    assert "Multiple sulfatase deficiency" in msd.name
    assert msd.mondo_id == "MONDO:0010088"
    assert len(msd.genes) >= 1
    assert any(g.gene_symbol == "SUMF1" for g in msd.genes)


def test_frequency_parser():
    loader = OrphanetLoader()
    cat, pct = loader.parse_frequency("HP:0040283")
    assert cat == FrequencyCategory.OCCASIONAL
    assert pct == 17.0

    cat, pct = loader.parse_frequency("85%")
    assert cat == FrequencyCategory.VERY_FREQUENT
    assert pct == 85.0

    cat, pct = loader.parse_frequency("1/2")
    assert cat == FrequencyCategory.FREQUENT
    assert pct == 50.0
