from pydantic import BaseModel
from typing import Optional, List
import uuid
from datetime import datetime


class JobCreateRequest(BaseModel):
    title: str
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_negotiable: bool = False
    city: Optional[str] = None
    remote_ok: bool = False
    description: Optional[str] = None
    accessibility_support: Optional[List[str]] = None
    disability_types: Optional[List[str]] = None
    disability_levels: Optional[List[str]] = None
    education_required: Optional[str] = None
    experience_required: Optional[str] = None
    skill_tags: Optional[List[str]] = None


class JobUpdateRequest(JobCreateRequest):
    pass


class JobOut(BaseModel):
    id: uuid.UUID
    company_id: uuid.UUID
    title: str
    salary_min: Optional[int]
    salary_max: Optional[int]
    salary_negotiable: bool
    city: Optional[str]
    remote_ok: bool
    description: Optional[str]
    accessibility_support: Optional[List[str]]
    disability_types: Optional[List[str]]
    skill_tags: Optional[List[str]]
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class JobListOut(BaseModel):
    id: uuid.UUID
    title: str
    salary_min: Optional[int]
    salary_max: Optional[int]
    salary_negotiable: bool
    city: Optional[str]
    remote_ok: bool
    accessibility_support: Optional[List[str]]
    status: str
    company_name: Optional[str] = None
    company_logo: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class JobAuditRequest(BaseModel):
    action: str  # approve|reject|flag
    note: Optional[str] = None
