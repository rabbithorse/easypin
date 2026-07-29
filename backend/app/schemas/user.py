from pydantic import BaseModel
from typing import Optional, List
import uuid
from datetime import datetime


class UserRegisterRequest(BaseModel):
    phone: str
    password: str
    name: Optional[str] = None


class UserLoginRequest(BaseModel):
    phone: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class BasicInfoUpdateRequest(BaseModel):
    name: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None
    education: Optional[str] = None
    school: Optional[str] = None
    disability_types: Optional[List[str]] = None
    disability_levels: Optional[List[str]] = None
    id_card_no: Optional[str] = None


class ResumeUpdateRequest(BaseModel):
    skills: Optional[List[str]] = None
    certificates: Optional[List[dict]] = None
    self_description: Optional[str] = None


class WorkExperienceCreate(BaseModel):
    company_name: str
    position: str
    start_date: datetime
    end_date: Optional[datetime] = None
    is_current: bool = False
    description: Optional[str] = None
    domain: Optional[str] = None


class JobPreferenceUpdate(BaseModel):
    industries: Optional[List[str]] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    work_type: Optional[str] = None
    city: Optional[str] = None
    remote_ok: bool = False
    accessibility_needs: Optional[List[str]] = None
    education_requirement: Optional[str] = None
    company_size: Optional[str] = None
    # Profile / notification settings (partial updates supported)
    resume_visible: Optional[bool] = None
    disability_share_level: Optional[str] = None
    notify_interview: Optional[bool] = None
    notify_application: Optional[bool] = None
    notify_job_match: Optional[bool] = None


class UserOut(BaseModel):
    id: uuid.UUID
    phone: str
    name: Optional[str]
    gender: Optional[str]
    age: Optional[int]
    education: Optional[str]
    disability_types: Optional[List[str]]
    status: str
    avatar_url: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class UserDetailOut(UserOut):
    school: Optional[str]
    disability_levels: Optional[List[str]]
    disability_cert_url: Optional[str]
    disability_cert_no: Optional[str]
    cert_authority: Optional[str]
    cert_expiry: Optional[datetime]
    employment_status: Optional[str]
