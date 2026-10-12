from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_api_root_and_health():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["project"] == "CLINEXA"

    health_resp = client.get("/api/health")
    assert health_resp.status_code == 200
    assert health_resp.json()["status"] == "HEALTHY"


def test_api_normalize_endpoint():
    payload = {
        "text": "I am 65 years old and have knee pain when walking.",
        "demographics": {
            "age": 65
        }
    }
    response = client.post("/api/v1/phenotypes/normalize", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert "phenotypes" in data
    assert "patient_context" in data
    assert data["patient_context"]["age"] == 65
    assert len(data["phenotypes"]) >= 1


def test_api_hpo_lookup_endpoint():
    response = client.get("/api/v1/phenotypes/HP:0001337")
    assert response.status_code == 200
    data = response.json()
    assert data["hpo_id"] == "HP:0001337"
    assert "Tremor" in data["name"]


def test_api_disease_endpoints():
    # Search endpoint
    resp1 = client.get("/api/v1/diseases/search?q=Fabry")
    assert resp1.status_code == 200
    data1 = resp1.json()
    assert data1["total_results"] >= 1

    # Lookup endpoint
    resp2 = client.get("/api/v1/diseases/ORPHA:58")
    assert resp2.status_code == 200
    data2 = resp2.json()
    assert data2["disease_id"] == "ORPHA:58"

    # Disease Phenotypes endpoint
    resp3 = client.get("/api/v1/diseases/ORPHA:58/phenotypes")
    assert resp3.status_code == 200
    assert isinstance(resp3.json(), list)
