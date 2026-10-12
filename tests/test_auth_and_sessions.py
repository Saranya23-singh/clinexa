import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.services.db_service import DatabaseService
from backend.reports.pdf_generator import generate_screening_pdf
from backend.services.companion_service import AIHealthCompanionService

client = TestClient(app)

@pytest.fixture(scope="module")
def db():
    return DatabaseService.get_instance()

def test_demo_account_login():
    res = client.post("/api/v1/auth/login", json={
        "email": "clinician@clinexa.org",
        "password": "Password123!"
    })
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["user"]["email"] == "clinician@clinexa.org"
    assert data["user"]["display_name"] == "Dr. Alex Rivera"

def test_user_registration_and_flow():
    test_email = "testuser_pytest@clinexa.org"
    # Ensure fresh state
    res_reg = client.post("/api/v1/auth/register", json={
        "email": test_email,
        "password": "SecurePassword123!",
        "display_name": "Test Patient",
        "age": 29,
        "sex": "Female",
        "clinical_context": "Family history of early neurological symptoms",
        "family_history": "Paternal uncle had motor neuropathy"
    })
    if res_reg.status_code == 400:
        # Already exists from previous run, log in
        res_login = client.post("/api/v1/auth/login", json={
            "email": test_email,
            "password": "SecurePassword123!"
        })
        assert res_login.status_code == 200
        token = res_login.json()["token"]
    else:
        assert res_reg.status_code == 200
        token = res_reg.json()["token"]

    headers = {"Authorization": f"Bearer {token}"}

    # Verify Profile
    res_me = client.get("/api/v1/auth/me", headers=headers)
    assert res_me.status_code == 200
    assert res_me.json()["email"] == test_email

    # Update Profile
    res_update = client.put("/api/v1/auth/profile", headers=headers, json={
        "age": 30,
        "display_name": "Test Patient Updated"
    })
    assert res_update.status_code == 200
    assert res_update.json()["age"] == 30
    assert res_update.json()["display_name"] == "Test Patient Updated"

    # Dashboard summary
    res_dash = client.get("/api/v1/dashboard/summary", headers=headers)
    assert res_dash.status_code == 200
    dash_data = res_dash.json()
    assert "metrics" in dash_data
    assert "recommended_steps" in dash_data

    # Save Screening Session
    res_save = client.post("/api/v1/sessions/save", headers=headers, json={
        "id": "CLX-PYTEST-01",
        "status": "INSUFFICIENT_EVIDENCE",
        "status_message": "Partial phenotype match, missing pathognomonic markers.",
        "narrative": "Patient reports periodic numbness in feet and mild hand tremor.",
        "demographics": {"age": 30, "sex": "female"},
        "observations": [
            {"original_text": "numbness in feet", "hpo_id": "HP:0003474", "hpo_term": "Paresthesia", "status": "PRESENT", "information_content": 6.8}
        ],
        "candidates": [],
        "evidence_summary": {"total_patient_observations": 1, "active_present_phenotypes": 1, "total_patient_ic": 6.8}
    })
    assert res_save.status_code == 200
    assert res_save.json()["id"] == "CLX-PYTEST-01"

    # Retrieve Screening Session
    res_get = client.get("/api/v1/sessions/CLX-PYTEST-01", headers=headers)
    assert res_get.status_code == 200
    assert res_get.json()["status"] == "INSUFFICIENT_EVIDENCE"

    # Test PDF Generation
    res_pdf = client.get("/api/v1/reports/pdf/CLX-PYTEST-01", headers=headers)
    assert res_pdf.status_code == 200
    assert res_pdf.headers["content-type"] == "application/pdf"
    assert len(res_pdf.content) > 1000

    # Test AI Companion Chat
    res_chat = client.post("/api/v1/companion/chat", headers=headers, json={
        "message": "What is Information Content?",
        "session_context_id": "CLX-PYTEST-01"
    })
    assert res_chat.status_code == 200
    assert "reply" in res_chat.json()
    assert len(res_chat.json()["suggested_questions"]) > 0

    # Add and update symptom
    res_sym = client.post("/api/v1/symptoms", headers=headers, json={
        "symptom_name": "Tremor in hands",
        "hpo_id": "HP:0001337",
        "hpo_term": "Tremor",
        "status": "PRESENT",
        "severity": "MILD"
    })
    assert res_sym.status_code == 200
    sym_id = res_sym.json()["id"]

    res_sym_up = client.put(f"/api/v1/symptoms/{sym_id}", headers=headers, json={
        "status": "IMPROVED",
        "notes": "Less noticeable after rest"
    })
    assert res_sym_up.status_code == 200
    assert res_sym_up.json()["status"] == "IMPROVED"

    # Delete session
    res_del_sess = client.delete("/api/v1/sessions/CLX-PYTEST-01", headers=headers)
    assert res_del_sess.status_code == 200
