import pytest
from backend.phenotype.normalizer import PhenotypeNormalizer
from backend.models.phenotype import PhenotypeStatus, MatchingMethod, AssertionStatus, SpecificityCategory


def test_normalizer_exact_and_synonym():
    normalizer = PhenotypeNormalizer(use_embeddings=False)

    # Exact term match
    res1 = normalizer.normalize_phrase("tremor")
    assert res1.status == PhenotypeStatus.NORMALIZED
    assert res1.hpo_id == "HP:0001337"
    assert res1.match_method == MatchingMethod.EXACT_NAME

    # Synonym match
    res2 = normalizer.normalize_phrase("hand tremor")
    assert res2.status == PhenotypeStatus.NORMALIZED
    assert res2.hpo_id == "HP:0001337" or "tremor" in res2.hpo_term.lower()


def test_normalizer_unresolved_handling():
    normalizer = PhenotypeNormalizer(use_embeddings=False)

    res = normalizer.normalize_phrase("feeling strange in morning")
    assert res.status == PhenotypeStatus.UNRESOLVED
    assert res.hpo_id is None
    assert res.hpo_term is None
    assert res.confidence == 0.0


def test_normalizer_negation_preservation():
    normalizer = PhenotypeNormalizer(use_embeddings=False)

    resp = normalizer.normalize_text("Patient has weakness but denies tremor.")
    assert len(resp.phenotypes) >= 1

    pheno_dict = {p.hpo_term.lower(): p for p in resp.phenotypes if p.hpo_term}
    if "tremor" in pheno_dict:
        assert pheno_dict["tremor"].assertion == AssertionStatus.ABSENT


def test_no_hpo_id_fabrication():
    normalizer = PhenotypeNormalizer(use_embeddings=False)

    resp = normalizer.normalize_text("xyz123 fake nonmedical phrase")
    for p in resp.phenotypes:
        if p.status == PhenotypeStatus.UNRESOLVED:
            assert p.hpo_id is None
    assert len(resp.unresolved_phrases) >= 1
