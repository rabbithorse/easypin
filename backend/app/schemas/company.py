from pydantic import BaseModel
from typing import Optional, List
import uuid
from datetime import datetime


class CompanyRegisterRequest(BaseModel):
    phone: str
    password: str
    name: str
    company_name: str
    credit_code: Optional[str] = None


class CompanyLoginRequest(BaseModel):
    phone: str
    password: str


class CompanyUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    accessibility_facilities: Optional[dict] = None


class CompanyOut(BaseModel):
    id: uuid.UUID
    name: str
    logo_url: Optional[str]
    credit_code: Optional[str]
    description: Optional[str]
    status: str
    trust_score: float
    created_at: datetime

    model_config = {"from_attributes": True}


class CompanyDetailOut(CompanyOut):
    accessibility_facilities: Optional[dict]
    business_license_url: Optional[str]
    founded_at: Optional[datetime]
