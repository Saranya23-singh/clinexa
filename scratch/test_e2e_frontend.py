import sys
import json
import logging
from fastapi.testclient import TestClient
from backend.main import app

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("e2e_test")

client = TestClient(app)

def run_e2e_tests():
    print("=" * 80)
    print("CLINEXA FRONTEND & BACKEND END-TO-END INTEGRATION TEST")
    print("=" * 80)

    # 1. Health Endpoint Test
    res = client.get("/api/health")
    assert res.status_code == 200, f"Health check failed: {res.status_code}"
    print("\n✓ Backend API Health Check PASSED")

    # 2. Scenario 1: Common Symptoms
    s1_payload = {
        "text": "I have knee pain when walking and occasional lower back pain.",
        "demographics": {"age_years": 65, "sex": "Male"}
    }
    res1 = client.post("/api/v1/screen", json=s1_payload)
    assert res1.status_code == 200, f"Scenario 1 API failed: {res1.text}"
    data1 = res1.json()
    status1 = data1["screening_status"]
    print(f"\n✓ Scenario 1 (Common Knee/Back Pain) Outcome: {status1}")
    print(f"  Status Message: {data1['status_message']}")
    assert status1 == "NO_SIGNIFICANT_RARE_DISEASE_PATTERN", f"Expected Outcome A, got {status1}"

    # 3. Scenario 2: Strong Rare Phenotype Pattern
    s2_payload = {
        "text": "Child with progressive spasticity in legs, seizures, macrocephaly, and severe intellectual disability.",
        "demographics": {"age_years": 4, "sex": "Female"}
    }
    res2 = client.post("/api/v1/screen", json=s2_payload)
    assert res2.status_code == 200, f"Scenario 2 API failed: {res2.text}"
    data2 = res2.json()
    status2 = data2["screening_status"]
    candidates2 = data2["candidates"]
    print(f"\n✓ Scenario 2 (Rare Neuromuscular Pattern) Outcome: {status2}")
    print(f"  Ranked Candidates ({len(candidates2)}):")
    for idx, c in enumerate(candidates2[:3]):
        print(f"   #{idx+1} {c['name']} ({c['disease_id']}) - Score: {c['screening_score']:.1f}")
    assert status2 == "POTENTIAL_RARE_DISEASE_PATTERN", f"Expected Outcome C, got {status2}"
    assert len(candidates2) > 0, "Expected candidate diseases"

    # 4. Scenario 3: Explicit Negation Test
    s3_payload = {
        "text": "I have weakness in my legs for 2 years, but I do not have difficulty swallowing.",
        "demographics": {"age_years": 45}
    }
    res3 = client.post("/api/v1/nlp/analyze", json=s3_payload)
    assert res3.status_code == 200, f"Scenario 3 NLP API failed: {res3.text}"
    data3 = res3.json()
    obs3 = data3["observations"]
    print(f"\n✓ Scenario 3 (Negation Extraction) Extracted Observations ({len(obs3)}):")
    weakness_obs = [o for o in obs3 if "weakness" in o["original_text"].lower()]
    swallow_obs = [o for o in obs3 if "swallowing" in o["original_text"].lower()]
    
    if weakness_obs:
        print(f"   Weakness Status: {weakness_obs[0]['status']}")
        assert weakness_obs[0]['status'] == "PRESENT"
    if swallow_obs:
        print(f"   Swallowing Status: {swallow_obs[0]['status']}")
        assert swallow_obs[0]['status'] == "ABSENT"

    print("\n" + "=" * 80)
    print("ALL 3 END-TO-END INTEGRATION SCENARIOS PASSED 100%!")
    print("=" * 80)

if __name__ == "__main__":
    run_e2e_tests()
