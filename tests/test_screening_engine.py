import pytest
from backend.ranking.screening_engine import RareDiseaseScreeningEngine
from backend.models.screening import ScreeningStatus, DemographicsInput


@pytest.fixture(scope="module")
def engine():
    return RareDiseaseScreeningEngine.get_instance()


def test_1_generic_knee_pain(engine):
    res = engine.screen("I have knee pain when walking.", user_demographics=DemographicsInput(age=65, sex="male"))
    assert res.screening_status == ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    assert len(res.candidates) == 0


def test_2_generic_back_pain(engine):
    res = engine.screen("I have lower back pain after lifting boxes.")
    assert res.screening_status == ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    assert len(res.candidates) == 0


def test_3_common_headache(engine):
    res = engine.screen("I have had a mild headache for two days.")
    assert res.screening_status == ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    assert len(res.candidates) == 0


def test_4_single_nonspecific_symptom(engine):
    res = engine.screen("I feel tired lately.")
    assert res.screening_status == ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    assert len(res.candidates) == 0


def test_5_multiple_rare_phenotypes(engine):
    res = engine.screen("I have progressive muscle weakness, difficulty climbing stairs, recurrent falls, and macrocephaly.", user_demographics=DemographicsInput(age=12, sex="male"))
    assert res.screening_status in (ScreeningStatus.POTENTIAL_RARE_DISEASE_PATTERN, ScreeningStatus.INSUFFICIENT_EVIDENCE)
    assert len(res.candidates) >= 1
    assert res.evidence_summary.active_present_phenotypes >= 2


def test_6_explicitly_absent_phenotype_penalty(engine):
    res1 = engine.screen("I have muscle weakness, seizures, and hearing loss.")
    res2 = engine.screen("I have muscle weakness, but I do not have seizures and no hearing loss.")
    
    # Negative evidence should reduce candidate compatibility or change status
    if res1.candidates and res2.candidates:
        c1 = res1.candidates[0]
        c2 = [c for c in res2.candidates if c.disease_id == c1.disease_id]
        if c2:
            assert c2[0].screening_score <= c1.screening_score


def test_7_unknown_phenotype_handling(engine):
    res = engine.screen("I have progressive muscle weakness.")
    assert res.evidence_summary.absent_negated_phenotypes == 0


def test_8_family_history_alone_no_rare_disease(engine):
    res = engine.screen("My father has seizures, but I have no symptoms.")
    assert res.screening_status == ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    assert len(res.candidates) == 0


def test_9_historical_symptom_alone_no_rare_disease(engine):
    res = engine.screen("I had seizures as a child, but have not had them for ten years.")
    assert res.screening_status == ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    assert len(res.candidates) == 0


def test_10_no_usable_symptoms(engine):
    res = engine.screen("I am feeling great today and reading books in the park.")
    assert res.screening_status == ScreeningStatus.NO_SIGNIFICANT_RARE_DISEASE_PATTERN
    assert len(res.candidates) == 0


def test_api_screen_endpoint():
    from fastapi.testclient import TestClient
    from backend.main import app

    client = TestClient(app)
    payload = {"text": "I have knee pain when walking."}
    response = client.post("/api/v1/screen", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["screening_status"] == "NO_SIGNIFICANT_RARE_DISEASE_PATTERN"
    assert "disclaimer" in data
