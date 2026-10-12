from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from backend.services.db_service import DatabaseService
from backend.api.auth import get_current_user

router = APIRouter(prefix="/api/v1", tags=["sessions & dashboard"])

def get_db() -> DatabaseService:
    return DatabaseService.get_instance()

class SaveSessionRequest(BaseModel):
    id: Optional[str] = None
    session_date: Optional[str] = None
    status: str
    status_message: Optional[str] = None
    status_reason: Optional[str] = None
    narrative: str
    demographics: Optional[Dict[str, Any]] = None
    observations: Optional[List[Dict[str, Any]]] = None
    candidates: Optional[List[Dict[str, Any]]] = None
    evidence_summary: Optional[Dict[str, Any]] = None
    questionnaires: Optional[Dict[str, Any]] = None
    clarifying_responses: Optional[List[Dict[str, Any]]] = None
    common_differentials: Optional[List[Dict[str, Any]]] = None
    doctor_prep: Optional[Dict[str, Any]] = None
    notes: Optional[str] = None
    is_completed: bool = True

class SymptomRecordRequest(BaseModel):
    symptom_name: str
    hpo_id: Optional[str] = None
    hpo_term: Optional[str] = None
    status: str = "PRESENT" # PRESENT, RESOLVED, IMPROVED, WORSENED
    severity: str = "UNKNOWN"
    progression: str = "UNKNOWN"
    recorded_date: Optional[str] = None
    notes: Optional[str] = None

class SymptomUpdateRequest(BaseModel):
    status: Optional[str] = None
    severity: Optional[str] = None
    progression: Optional[str] = None
    notes: Optional[str] = None

class ReminderCreateRequest(BaseModel):
    title: str
    reminder_type: str = "APPOINTMENT" # APPOINTMENT, SYMPTOM_CHECK, RECORD_UPDATE
    due_date: str

# --- Screening Sessions Endpoints ---
@router.post("/sessions", summary="Save a complete or in-progress screening session (REST alias)")
@router.post("/sessions/save", summary="Save a complete or in-progress screening session")
def save_session(
    request: SaveSessionRequest,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    session = db.save_screening_session(
        user_id=current_user["id"],
        session_id=request.id,
        session_date=request.session_date,
        status=request.status,
        status_message=request.status_message,
        status_reason=request.status_reason,
        narrative=request.narrative,
        demographics=request.demographics,
        observations=request.observations,
        candidates=request.candidates,
        evidence_summary=request.evidence_summary,
        questionnaires=request.questionnaires,
        clarifying_responses=request.clarifying_responses,
        common_differentials=request.common_differentials,
        doctor_prep=request.doctor_prep,
        notes=request.notes,
        is_completed=request.is_completed
    )
    return session


@router.get("/sessions", summary="List all saved screening sessions for current user")
def list_sessions(
    limit: int = 50,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    return db.list_user_screenings(current_user["id"], limit=limit)

@router.get("/sessions/{session_id}", summary="Get detailed record of a specific screening session")
def get_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    session = db.get_screening_session(session_id, current_user["id"])
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")
    return session

@router.delete("/sessions/{session_id}", summary="Delete a screening session")
def delete_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    success = db.delete_screening_session(session_id, current_user["id"])
    if not success:
        raise HTTPException(status_code=404, detail="Screening session not found or already deleted.")
    return {"message": "Session deleted successfully."}

# --- Personal Dashboard Summary Endpoint ---
@router.get("/dashboard/summary", summary="Retrieve aggregated personal health dashboard metrics")
def get_dashboard_summary(
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    screenings = db.list_user_screenings(current_user["id"], limit=10)
    symptoms = db.list_user_symptoms(current_user["id"])
    reminders = db.list_user_reminders(current_user["id"])

    completed_count = sum(1 for s in screenings if s.get("is_completed", 1))
    incomplete_count = sum(1 for s in screenings if not s.get("is_completed", 1))

    latest_screening = screenings[0] if screenings else None
    latest_outcome = latest_screening["status"] if latest_screening else None
    latest_date = latest_screening["session_date"] if latest_screening else None

    # Derive active symptoms
    active_symptoms = [sym for sym in symptoms if sym.get("status") in ("PRESENT", "WORSENED")]

    # Calculate recommended next steps based on latest screening outcome
    recommended_steps = []
    if latest_outcome == "POTENTIAL_RARE_DISEASE_PATTERN":
        recommended_steps.append({
            "id": "step-1",
            "title": "Prepare Clinical Discussion Summary",
            "description": "Download your clinical PDF report with ranked candidate diseases and supporting HPO phenotypes to review with a clinical geneticist or specialist.",
            "action": "download_report",
            "priority": "HIGH"
        })
        recommended_steps.append({
            "id": "step-2",
            "title": "Document Family Medical History",
            "description": "Add any known hereditary, neurological, or autoimmune conditions among first-degree relatives to your profile.",
            "action": "update_profile",
            "priority": "MEDIUM"
        })
    elif latest_outcome == "INSUFFICIENT_EVIDENCE":
        recommended_steps.append({
            "id": "step-1",
            "title": "Record Symptom Duration & Progression",
            "description": "Log additional details regarding onset age and whether symptoms occur continuously or in episodic attacks.",
            "action": "track_symptoms",
            "priority": "MEDIUM"
        })
    else:
        recommended_steps.append({
            "id": "step-1",
            "title": "Start a Guided Screening",
            "description": "Enter your clinical narrative or symptom description to evaluate against Orphanet and Human Phenotype Ontology datasets.",
            "action": "new_screening",
            "priority": "NORMAL"
        })

    return {
        "user": current_user,
        "metrics": {
            "total_completed_screenings": completed_count,
            "incomplete_sessions": incomplete_count,
            "latest_screening_date": latest_date,
            "latest_screening_outcome": latest_outcome,
            "tracked_symptoms_count": len(symptoms),
            "active_symptoms_count": len(active_symptoms),
            "pending_reminders_count": sum(1 for r in reminders if not r.get("completed"))
        },
        "recent_screenings": screenings[:5],
        "active_symptoms": active_symptoms[:6],
        "reminders": reminders[:5],
        "recommended_steps": recommended_steps
    }

# --- Symptoms Timeline Endpoints ---
@router.get("/symptoms", summary="Get logged symptoms timeline")
def get_symptoms(
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    return db.list_user_symptoms(current_user["id"])

@router.post("/symptoms", summary="Record a new symptom in the patient timeline")
def add_symptom(
    request: SymptomRecordRequest,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    return db.record_symptom(
        user_id=current_user["id"],
        symptom_name=request.symptom_name,
        hpo_id=request.hpo_id,
        hpo_term=request.hpo_term,
        status=request.status,
        severity=request.severity,
        progression=request.progression,
        recorded_date=request.recorded_date,
        notes=request.notes
    )

@router.put("/symptoms/{symptom_id}", summary="Update an existing symptom's status or notes")
def update_symptom(
    symptom_id: str,
    request: SymptomUpdateRequest,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    res = db.update_symptom(symptom_id, current_user["id"], request.model_dump(exclude_unset=True))
    if not res:
        raise HTTPException(status_code=404, detail="Symptom record not found.")
    return res

@router.delete("/symptoms/{symptom_id}", summary="Delete a symptom record")
def delete_symptom(
    symptom_id: str,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    success = db.delete_symptom(symptom_id, current_user["id"])
    if not success:
        raise HTTPException(status_code=404, detail="Symptom not found.")
    return {"message": "Symptom deleted successfully."}

# --- Reminders Endpoints ---
@router.get("/reminders", summary="Get user reminders")
def get_reminders(
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    return db.list_user_reminders(current_user["id"])

@router.post("/reminders", summary="Create a new reminder")
def create_reminder(
    request: ReminderCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    return db.create_reminder(
        user_id=current_user["id"],
        title=request.title,
        reminder_type=request.reminder_type,
        due_date=request.due_date
    )

@router.put("/reminders/{reminder_id}/toggle", summary="Toggle reminder completion")
def toggle_reminder(
    reminder_id: str,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    res = db.toggle_reminder(reminder_id, current_user["id"])
    if not res:
        raise HTTPException(status_code=404, detail="Reminder not found.")
    return res
