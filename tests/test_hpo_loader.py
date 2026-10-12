import pytest
from backend.phenotype.hpo_loader import HPOLoader, HPOTerm


def test_hpo_loader_singleton():
    loader = HPOLoader.get_instance()
    assert loader is not None
    assert loader.is_loaded is True
    assert len(loader.terms) > 1000


def test_hpo_term_lookup_exact():
    loader = HPOLoader.get_instance()
    res = loader.lookup_by_exact_name("tremor")
    assert res is not None
    term, conf = res
    assert term.hpo_id == "HP:0001337"
    assert conf == 1.0


def test_hpo_term_lookup_synonym():
    loader = HPOLoader.get_instance()
    res = loader.lookup_by_synonym("hand tremor")
    if not res:
        res = loader.lookup_by_synonym("shaking hands")
    assert res is not None
    term, conf, syn_type = res
    assert term.hpo_id == "HP:0001337" or "tremor" in term.name.lower()


def test_information_content_calculation():
    loader = HPOLoader.get_instance()
    term = loader.get_term("HP:0001337")
    assert term is not None
    assert term.information_content >= 0.0
