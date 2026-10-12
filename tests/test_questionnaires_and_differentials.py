import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.models.questionnaire import (
    StructuredQuestionnaire,
    DurationOnsetDetail,
    ProgressionDetail,
    BodyAreaDetail,
    FamilyHistoryDetail,
    ClarifyingResponse
)
from backend.nlp.clarifying_engine import ClarifyingQuestionEngine
from backend.ranking.common_differentials import CommonDifferentialKnowledgeBase
from backend.services.doctor_prep_service import DoctorPreparationService
from backend.services.db_service import DatabaseService

client = TestClient(app)

@pytest.fixture
def auth_headers():
    login_res = client.post("/api/v1/auth/demo")
    assert login_res.status_code == 200
    token = login_res.json()["token"]
    return {"Authorization": f"Bearer {token}"}

# =========================================================================
# 1. Pydantic Models & Questionnaire Serialization Tests
# =========================================================================

def test_questionnaire_pydantic_validation():
    """Verify all 4 questionnaire models serialize and validate correctly."""
    duration = DurationOnsetDetail(
        onset_timing="1 to 3 years ago",
        onset_pattern="Gradual",
        duration_value=24,
        duration_unit="months",
        temporal_pattern="Constant",
        frequency="Daily",
        episode_duration="Continuous",
        duration_change="Becoming more frequent/longer",
        notes="First noticed after long walks"
    )
    progression = ProgressionDetail(
        trajectory="Worsening / Progressive",
        worsening_pace="Gradually over months/years",
        episodic="No, constant background symptom",
        symptom_free_periods="No, never completely free of symptoms",
        triggers="Physical exertion",
        relieving_factors="Prolonged rest",
        associated_symptoms="Muscle stiffness",
        daily_interference="Moderate (modifies activities)"
    )
    body_area = BodyAreaDetail(
        areas=["Hips and legs", "Feet and toes"],
        laterality="Both sides (bilateral)",
        distribution="Spread across a regional area",
        radiation="Yes",
        radiation_target="Into calf muscles",
        location_precision="Approximate region"
    )
    family_hist = FamilyHistoryDetail(
        has_relative="Yes",
        relative_relation="Father",
        relative_onset_age="50",
        known_diagnosis="Peripheral neuropathy",
        confirmation_status="Medically confirmed / Genetic test",
        explanation="Father experienced similar bilateral lower extremity weakness"
    )
    
    q = StructuredQuestionnaire(
        duration=duration,
        progression=progression,
        body_area=body_area,
        family_history=family_hist
    )

    data = q.model_dump()
    assert data["duration"]["duration_value"] == 24
    assert data["progression"]["trajectory"] == "Worsening / Progressive"
    assert "Hips and legs" in data["body_area"]["areas"]
    assert data["family_history"]["has_relative"] == "Yes"

# =========================================================================
# 2. Clarifying Question Engine Tests
# =========================================================================

def test_clarifying_engine_selects_pain_and_weakness_questions():
    """Verify ClarifyingQuestionEngine generates targeted pain and weakness follow-ups."""
    engine = ClarifyingQuestionEngine.get_instance()
    narrative = "I have experienced progressive weakness in my legs and sharp pain when walking."
    
    questions = engine.generate_clarifying_questions(narrative=narrative)
    assert len(questions) > 0
    categories = [q.category.lower() if isinstance(q.category, str) else q.category.value.lower() for q in questions]
    assert any("pain" in c or "weakness" in c for c in categories)
    
    # Check question fields
    q = questions[0]
    assert q.id is not None
    assert (q.question_text or q.prompt) is not None
    assert len(q.options) >= 2
    assert (q.rationale or q.explanation) is not None

def test_clarifying_engine_respects_already_answered():
    """Verify questions marked as already answered are not duplicated."""
    engine = ClarifyingQuestionEngine.get_instance()
    narrative = "Severe recurrent headaches on one side."
    
    all_q = engine.generate_clarifying_questions(narrative=narrative)
    if all_q:
        first_id = all_q[0].id
        filtered_q = engine.generate_clarifying_questions(narrative=narrative, already_answered_ids=[first_id])
        assert not any(q.id == first_id for q in filtered_q)

# =========================================================================
# 3. Common Differential Knowledge Base Tests
# =========================================================================

def test_common_differential_kb_evaluation():
    """Verify common differential considerations are evaluated and grounded in medical sources."""
    kb = CommonDifferentialKnowledgeBase.get_instance()
    narrative = "Throbbing headache on one side of head, with nausea and sensitivity to light."
    observations = [
        {"hpo_id": "HP:0002076", "hpo_term": "Migraine", "status": "PRESENT"},
        {"hpo_id": "HP:0002018", "hpo_term": "Nausea", "status": "PRESENT"},
        {"hpo_id": "HP:0000613", "hpo_term": "Photophobia", "status": "PRESENT"}
    ]
    
    diffs = kb.evaluate_differentials(narrative, observations)
    assert len(diffs) > 0
    migraine = next((d for d in diffs if "migraine" in d.name.lower()), None)
    assert migraine is not None
    assert "Migraine" in migraine.name
    assert migraine.source_reference is not None
    assert len(migraine.supporting_findings) > 0
    assert (migraine.suggested_evaluation or migraine.recommended_clinical_evaluation) is not None

# =========================================================================
# 4. Doctor Preparation Service Tests
# =========================================================================

def test_doctor_prep_summary_and_red_flag_detection():
    """Verify DoctorPreparationService generates executive summary, questions, and red flags."""
    service = DoctorPreparationService.get_instance()
    narrative = "I have experienced progressive bilateral weakness in my legs and acute chest pain."
    questionnaire = StructuredQuestionnaire(
        duration=DurationOnsetDetail(onset_timing="6 months ago", temporal_pattern="Constant"),
        body_area=BodyAreaDetail(areas=["Hips and legs"], laterality="Both sides (bilateral)")
    )
    observations = [
        {"hpo_id": "HP:0007340", "hpo_term": "Lower limb muscle weakness", "status": "PRESENT"},
        {"hpo_id": "HP:0001635", "hpo_term": "Chest pain", "status": "PRESENT"}
    ]
    
    prep = service.generate_preparation(
        narrative=narrative,
        questionnaires=questionnaire,
        clarifying_responses=[],
        observations=observations,
        screening_outcome="POTENTIAL_RARE_DISEASE_PATTERN"
    )
    
    assert prep.symptom_summary is not None
    assert len(prep.key_history_points) > 0
    assert len(prep.questions_for_doctor) > 0
    # Chest pain should trigger urgent red flag warning
    assert len(prep.red_flags) > 0
    assert any("chest pain" in rf.lower() for rf in prep.red_flags)

# =========================================================================
# 5. Full Screening API Endpoints Integration Tests
# =========================================================================

def test_clarifying_questions_api_endpoint():
    """Verify POST /api/v1/clarifying-questions endpoint works end-to-end."""
    res = client.post("/api/v1/clarifying-questions", json={
        "narrative": "Child with seizures and progressive difficulty walking.",
        "already_answered_ids": []
    })
    assert res.status_code == 200
    questions = res.json()
    assert isinstance(questions, list)
    assert len(questions) > 0
    assert ("question_text" in questions[0] or "prompt" in questions[0])
    assert ("rationale" in questions[0] or "explanation" in questions[0])

def test_screening_endpoint_with_questionnaires_and_differentials():
    """Verify POST /api/v1/screen returns both common differentials and rare disease candidates."""
    payload = {
        "text": "My skin becomes pale when exposed to cold and sunlight. I have joint pain in my fingers and recurrent severe migraines.",
        "demographics": {
            "age": 32,
            "sex": "Female"
        },
        "questionnaires": {
            "duration": {
                "onset_timing": "1 to 3 years ago",
                "duration_value": 24,
                "duration_unit": "months",
                "temporal_pattern": "Intermittent"
            },
            "body_area": {
                "areas": ["Hands and fingers", "Head and face"],
                "laterality": "Both sides (bilateral)"
            },
            "progression": {
                "trajectory": "Worsening / Progressive",
                "triggers": "Cold exposure and stress"
            },
            "family_history": {
                "has_relative": "No known family history"
            }
        },
        "clarifying_responses": [
            {
                "question_id": "CLARIFY-PAIN-01",
                "category": "pain",
                "answer_value": "Burning / Aching",
                "answer_type": "positive",
                "details": "Affects distal finger joints"
            }
        ]
    }
    
    res = client.post("/api/v1/screen", json=payload)
    assert res.status_code == 200
    data = res.json()
    
    # Must contain screening status and patient observations
    assert "screening_status" in data
    assert "patient_observations" in data
    assert len(data["patient_observations"]) > 0
    
    # Must contain separated Common Differentials
    assert "common_differentials" in data
    assert isinstance(data["common_differentials"], list)
    
    # Must contain Doctor Preparation Summary
    assert "doctor_preparation" in data
    assert data["doctor_preparation"] is not None
    assert "symptom_summary" in data["doctor_preparation"]
    assert "questions_for_doctor" in data["doctor_preparation"]

def test_database_persistence_of_questionnaires(auth_headers):
    """Verify screening sessions persist and retrieve questionnaires and doctor prep."""
    db = DatabaseService.get_instance()
    user = db.get_user_by_email("clinician@clinexa.org")
    assert user is not None
    user_id = user["id"]
    
    saved = db.save_screening_session(
        session_id="CLX-TEST-PERSIST-01",
        user_id=user_id,
        session_date="2026-10-12",
        status="POTENTIAL_RARE_DISEASE_PATTERN",
        status_message="Multi-phenotype alignment detected",
        status_reason="High IC phenotype match",
        narrative="Progressive limb weakness for 2 years.",
        demographics={"age": 45, "sex": "Male"},
        observations=[{"hpo_id": "HP:0001324", "hpo_term": "Muscle weakness", "status": "PRESENT"}],
        candidates=[{"disease_id": "ORPHA:2429", "name": "Spastic paraplegia", "screening_score": 12.5}],
        evidence_summary={"active_present_phenotypes": 1},
        questionnaires={
            "duration": {"duration_value": 24, "duration_unit": "months"},
            "progression": {"trajectory": "Worsening / Progressive"}
        },
        clarifying_responses=[
            {"question_id": "CLARIFY-WEAK-01", "answer_value": "Both sides"}
        ],
        common_differentials=[
            {"condition_id": "DIFF-002", "name": "Cervical Radiculopathy"}
        ],
        doctor_prep={
            "symptom_summary": "45-year-old male with progressive bilateral limb weakness for 24 months."
        }
    )
    assert saved is not None
    session_id = saved["id"]
    
    retrieved = db.get_screening_session(session_id, user_id=user_id)
    assert retrieved is not None
    assert retrieved["questionnaires"] is not None
    assert retrieved["questionnaires"]["duration"]["duration_value"] == 24
    assert retrieved["clarifying_responses"][0]["question_id"] == "CLARIFY-WEAK-01"
    assert retrieved["common_differentials"][0]["condition_id"] == "DIFF-002"
    assert "progressive bilateral limb weakness" in retrieved["doctor_prep"]["symptom_summary"]

def test_ai_companion_doctor_preparation_chat(auth_headers):
    """Verify AI Companion responds effectively to 'Help me describe my symptoms to a doctor'."""
    res = client.post(
        "/api/v1/companion/chat",
        headers=auth_headers,
        json={"message": "Help me describe my symptoms to a doctor"}
    )
    assert res.status_code == 200
    data = res.json()
    assert "reply" in data
    assert len(data["reply"]) > 50
    # Must provide structured doctor preparation guidance
    assert "doctor" in data["reply"].lower() or "symptom" in data["reply"].lower()
