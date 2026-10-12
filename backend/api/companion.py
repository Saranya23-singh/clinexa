from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from backend.services.companion_service import AIHealthCompanionService
from backend.services.db_service import DatabaseService
from backend.api.auth import get_current_user

router = APIRouter(prefix="/api/v1/companion", tags=["companion"])

def get_companion() -> AIHealthCompanionService:
    return AIHealthCompanionService.get_instance()

def get_db() -> DatabaseService:
    return DatabaseService.get_instance()

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_context_id: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
    suggested_questions: List[str]
    session_context_id: Optional[str] = None

@router.post("/chat", response_model=ChatResponse, summary="Chat with grounded Clinical AI Companion")
def chat(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
    companion: AIHealthCompanionService = Depends(get_companion)
):
    try:
        res = companion.respond(
            message=request.message,
            user_id=current_user["id"],
            session_context_id=request.session_context_id
        )
        return ChatResponse(**res)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Companion service error: {str(e)}")

@router.get("/history", summary="Get recent conversation history with companion")
def get_history(
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    return db.get_chat_history(current_user["id"])
