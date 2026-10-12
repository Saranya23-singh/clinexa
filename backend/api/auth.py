from fastapi import APIRouter, HTTPException, Depends, Header, status
from typing import Optional
from backend.models.user import (
    UserRegisterRequest,
    UserLoginRequest,
    UserProfileUpdate,
    UserResponse,
    TokenResponse
)
from backend.services.db_service import DatabaseService

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

def get_db() -> DatabaseService:
    return DatabaseService.get_instance()

def get_current_user(
    authorization: Optional[str] = Header(None),
    db: DatabaseService = Depends(get_db)
) -> dict:
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided."
        )
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format. Expected 'Bearer <token>'."
        )
    token = parts[1]
    user = db.get_user_from_token(token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired or token is invalid. Please log in again."
        )
    return user

def get_optional_user(
    authorization: Optional[str] = Header(None),
    db: DatabaseService = Depends(get_db)
) -> Optional[dict]:
    if not authorization:
        return None
    try:
        parts = authorization.split()
        if len(parts) == 2 and parts[0].lower() == "bearer":
            return db.get_user_from_token(parts[1])
    except Exception:
        pass
    return None

@router.post("/register", response_model=TokenResponse, summary="Register a new personal user account")
def register(request: UserRegisterRequest, db: DatabaseService = Depends(get_db)):
    existing = db.get_user_by_email(request.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )
    user = db.create_user(
        email=request.email,
        password=request.password,
        display_name=request.display_name,
        age=request.age,
        sex=request.sex,
        clinical_context=request.clinical_context,
        family_history=request.family_history
    )
    token = db.create_auth_token(user["id"])
    return TokenResponse(
        token=token,
        user=UserResponse(**user)
    )

@router.post("/login", response_model=TokenResponse, summary="Log in with email and password")
def login(request: UserLoginRequest, db: DatabaseService = Depends(get_db)):
    user = db.authenticate_user(request.email, request.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Please check your credentials."
        )
    token = db.create_auth_token(user["id"])
    return TokenResponse(
        token=token,
        user=UserResponse(**user)
    )

@router.post("/demo", response_model=TokenResponse, summary="Log in directly with seeded clinician demo account")
def login_demo(db: DatabaseService = Depends(get_db)):
    user = db.authenticate_user("clinician@clinexa.org", "Password123!")
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo account not initialized."
        )
    token = db.create_auth_token(user["id"])
    return TokenResponse(
        token=token,
        user=UserResponse(**user)
    )

@router.get("/me", response_model=UserResponse, summary="Get current authenticated user profile")
def get_profile(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

@router.put("/profile", response_model=UserResponse, summary="Update user profile details")
def update_profile(
    updates: UserProfileUpdate,
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    updated = db.update_user_profile(current_user["id"], updates.model_dump(exclude_unset=True))
    return UserResponse(**updated)

@router.post("/logout", summary="Log out and invalidate session token")
def logout(
    authorization: Optional[str] = Header(None),
    db: DatabaseService = Depends(get_db)
):
    if authorization:
        parts = authorization.split()
        if len(parts) == 2 and parts[0].lower() == "bearer":
            db.revoke_auth_token(parts[1])
    return {"message": "Logged out successfully."}

@router.delete("/delete-account", summary="Permanently delete user account and associated health data")
def delete_account(
    current_user: dict = Depends(get_current_user),
    db: DatabaseService = Depends(get_db)
):
    success = db.delete_user(current_user["id"])
    if not success:
        raise HTTPException(status_code=500, detail="Failed to delete account.")
    return {"message": "Account and all associated personal records permanently deleted."}
