import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.services.db_service import DatabaseService

client = TestClient(app)

@pytest.fixture(scope="module")
def db():
    return DatabaseService.get_instance()

# ==========================================
# PART 4A — Authentication Regression Tests
# ==========================================

def test_auth_demo_endpoint_succeeds():
    """Verify demo login endpoint returns token and Dr. Alex Rivera profile."""
    res = client.post("/api/v1/auth/demo")
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["token_type"] == "Bearer"
    assert data["user"]["email"] == "clinician@clinexa.org"
    assert data["user"]["display_name"] == "Dr. Alex Rivera"
    assert data["user"]["clinical_context"] is not None

def test_auth_valid_login_succeeds():
    """Verify standard credentials login succeeds."""
    res = client.post("/api/v1/auth/login", json={
        "email": "clinician@clinexa.org",
        "password": "Password123!"
    })
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["user"]["email"] == "clinician@clinexa.org"

def test_auth_invalid_credentials_returns_401():
    """Verify invalid credentials return 401 with helpful error detail."""
    res = client.post("/api/v1/auth/login", json={
        "email": "clinician@clinexa.org",
        "password": "WrongPassword999!"
    })
    assert res.status_code == 401
    assert "Invalid email or password" in res.json()["detail"]

def test_auth_profile_retrieval_and_logout_revocation():
    """Verify token can access /me and logout invalidates token."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "clinician@clinexa.org",
        "password": "Password123!"
    })
    token = login_res.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # /me succeeds
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "clinician@clinexa.org"

    # Logout
    logout_res = client.post("/api/v1/auth/logout", headers=headers)
    assert logout_res.status_code == 200

    # Token is now revoked
    me_after = client.get("/api/v1/auth/me", headers=headers)
    assert me_after.status_code == 401

# ==========================================
# PART 4B — Clinical Extraction Regression Tests
# ==========================================

SYNTHETIC_NARRATIVE = (
    "My skin becomes pale when exposed to sunlight. I experience joint pain in my fingers, "
    "nausea almost every morning, and severe migraines. Symptoms began two years ago and "
    "have gradually worsened. They primarily affect my upper limbs."
)

def test_clinical_nlp_extraction_structured_response():
    """Verify synthetic clinical narrative extracts structured observations and maps to HPO."""
    res = client.post("/api/v1/nlp/analyze", json={
        "text": SYNTHETIC_NARRATIVE
    })
    assert res.status_code == 200
    data = res.json()
    assert "observations" in data
    assert isinstance(data["observations"], list)
    assert len(data["observations"]) > 0

    # Check for mapped HPO findings
    mapped_terms = [obs for obs in data["observations"] if obs["hpo_id"] is not None]
    assert len(mapped_terms) >= 3

    hpo_ids = {obs["hpo_id"] for obs in mapped_terms}
    # Verify key phenotypes are extracted
    assert any("HP:" in hid for hid in hpo_ids)

    # Check patient context and summary
    assert "summary" in data
    assert "patient_context" in data

def test_clinical_nlp_validation_error_on_short_text():
    """Verify text shorter than minimum length returns 422 validation error."""
    res = client.post("/api/v1/nlp/analyze", json={
        "text": "ab"
    })
    assert res.status_code == 422

def test_clinical_nlp_negation_and_family_history():
    """Verify negation and family history statuses are preserved in extraction."""
    narrative = "I have muscle weakness in legs. I do not have difficulty swallowing. My mother had seizures."
    res = client.post("/api/v1/nlp/analyze", json={"text": narrative})
    assert res.status_code == 200
    obs = res.json()["observations"]

    # Negation check
    absent = [o for o in obs if o["status"] == "ABSENT"]
    assert len(absent) >= 1
    assert any("swallowing" in o["original_text"] for o in absent)

    # Family history check
    fam = [o for o in obs if o["status"] == "FAMILY_HISTORY"]
    assert len(fam) >= 1

def test_full_screening_pipeline_synthetic_case():
    """Verify full rare-disease screening engine with the synthetic narrative."""
    res = client.post("/api/v1/screen", json={
        "text": SYNTHETIC_NARRATIVE
    })
    assert res.status_code == 200
    data = res.json()
    assert "screening_status" in data
    assert "candidates" in data
    assert "evidence_summary" in data
    assert data["evidence_summary"]["active_present_phenotypes"] >= 3
