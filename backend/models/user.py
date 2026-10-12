from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Dict, Any, List
from datetime import datetime


class UserRegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    display_name: str = Field(..., min_length=1, max_length=100)
    age: Optional[int] = Field(None, ge=0, le=125)
    sex: Optional[str] = None
    clinical_context: Optional[str] = None
    family_history: Optional[str] = None


class UserLoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1)


class UserProfileUpdate(BaseModel):
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    age: Optional[int] = Field(None, ge=0, le=125)
    sex: Optional[str] = None
    clinical_context: Optional[str] = None
    family_history: Optional[str] = None


class UserResponse(BaseModel):
    id: str
    email: str
    display_name: str
    age: Optional[int] = None
    sex: Optional[str] = None
    clinical_context: Optional[str] = None
    family_history: Optional[str] = None
    created_at: str
    updated_at: str


class TokenResponse(BaseModel):
    token: str
    token_type: str = "Bearer"
    user: UserResponse
