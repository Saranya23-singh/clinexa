from fastapi import APIRouter, HTTPException, Depends, Response
from fastapi.responses import StreamingResponse
import io
from backend.services.db_service import DatabaseService
from backend.api.auth import get_current_user, get_optional_user
from backend.reports.pdf_generator import generate_screening_pdf

router = APIRouter(prefix="/api/v1/reports", tags=["reports"])

def get_db() -> DatabaseService:
    return DatabaseService.get_instance()

@router.get("/pdf/{session_id}", summary="Download a clinical-grade PDF report for a screening session")
def download_screening_pdf(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    session = db.get_screening_session(session_id, current_user["id"])
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")

    pdf_bytes = generate_screening_pdf(session, current_user)

    filename = f"Clinexa_Report_{session_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=\"{filename}\"",
            "Cache-Control": "no-cache"
        }
    )

@router.get("/preview/{session_id}", summary="Preview screening report PDF inline in browser")
def preview_screening_pdf(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    session = db.get_screening_session(session_id, current_user["id"])
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")

    pdf_bytes = generate_screening_pdf(session, current_user)

    filename = f"Clinexa_Report_{session_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename=\"{filename}\"",
            "Cache-Control": "no-cache"
        }
    )

@router.get("/{session_id}", summary="Get JSON report data for a screening session")
def get_report_json(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    session = db.get_screening_session(session_id, current_user["id"])
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")
    return {
        "session": session,
        "user": {
            "display_name": current_user.get("display_name"),
            "email": current_user.get("email"),
            "age": current_user.get("age"),
            "sex": current_user.get("sex")
        }
    }
