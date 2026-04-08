from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser, AuditLog
from app.models.company import Company, TrustScoreLog, FieldInspectionRecord
from app.models.enums import CompanyStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["P端-企业管理"])


class StatusUpdateRequest(BaseModel):
    status: str
    reason: Optional[str] = None


class TrustScoreRequest(BaseModel):
    delta: float
    reason: str


class InspectionCreateRequest(BaseModel):
    inspected_at: datetime
    result: str
    media_urls: Optional[list] = None


@router.get("")
async def list_companies(
    status: Optional[str] = Query(None),
    name: Optional[str] = Query(None),
    credit_code: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if status:
        try:
            conditions.append(Company.status == CompanyStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态")
    if name:
        conditions.append(Company.name.ilike(f"%{name}%"))
    if credit_code:
        conditions.append(Company.credit_code.ilike(f"%{credit_code}%"))

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(Company).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Company)
        .where(base_where)
        .order_by(Company.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    companies = result.scalars().all()

    items = [
        {
            "id": str(c.id),
            "name": c.name,
            "credit_code": c.credit_code,
            "status": c.status.value,
            "trust_score": c.trust_score,
            "logo_url": c.logo_url,
            "created_at": c.created_at.isoformat(),
        }
        for c in companies
    ]

    return success({
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
        },
    })


@router.get("/{company_id}")
async def get_company_detail(
    company_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="企业不存在")

    return success({
        "id": str(company.id),
        "name": company.name,
        "founded_at": company.founded_at.isoformat() if company.founded_at else None,
        "logo_url": company.logo_url,
        "business_license_url": company.business_license_url,
        "credit_code": company.credit_code,
        "description": company.description,
        "accessibility_facilities": company.accessibility_facilities,
        "status": company.status.value,
        "trust_score": company.trust_score,
        "reject_reason": company.reject_reason,
        "created_at": company.created_at.isoformat(),
        "updated_at": company.updated_at.isoformat(),
    })


@router.patch("/{company_id}/status")
async def update_company_status(
    company_id: uuid.UUID,
    req: StatusUpdateRequest,
    request: Request,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="企业不存在")

    try:
        new_status = CompanyStatus(req.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="无效的状态值")

    old_status = company.status.value
    company.status = new_status
    if req.reason:
        company.reject_reason = req.reason

    ip = request.client.host if request.client else None
    log = AuditLog(
        admin_id=admin.id,
        action="UPDATE_COMPANY_STATUS",
        target_type="company",
        target_id=str(company_id),
        detail={"from": old_status, "to": req.status, "reason": req.reason},
        ip=ip,
    )
    db.add(log)
    await db.commit()

    return success({"id": str(company_id), "status": company.status.value})


@router.patch("/{company_id}/trust-score")
async def adjust_trust_score(
    company_id: uuid.UUID,
    req: TrustScoreRequest,
    request: Request,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Company).where(Company.id == company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="企业不存在")

    old_score = company.trust_score
    company.trust_score = max(0.0, min(100.0, company.trust_score + req.delta))

    score_log = TrustScoreLog(
        company_id=company_id,
        admin_id=admin.id,
        delta=req.delta,
        reason=req.reason,
    )
    db.add(score_log)

    ip = request.client.host if request.client else None
    audit_log = AuditLog(
        admin_id=admin.id,
        action="ADJUST_TRUST_SCORE",
        target_type="company",
        target_id=str(company_id),
        detail={"from": old_score, "to": company.trust_score, "delta": req.delta, "reason": req.reason},
        ip=ip,
    )
    db.add(audit_log)
    await db.commit()

    return success({
        "id": str(company_id),
        "old_trust_score": old_score,
        "new_trust_score": company.trust_score,
        "delta": req.delta,
    })


@router.post("/{company_id}/inspections")
async def create_inspection(
    company_id: uuid.UUID,
    req: InspectionCreateRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    company_result = await db.execute(select(Company).where(Company.id == company_id))
    if not company_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="企业不存在")

    record = FieldInspectionRecord(
        company_id=company_id,
        admin_id=admin.id,
        inspected_at=req.inspected_at,
        result=req.result,
        media_urls=req.media_urls,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)

    return success({
        "id": str(record.id),
        "company_id": str(company_id),
        "inspected_at": record.inspected_at.isoformat(),
        "result": record.result,
        "media_urls": record.media_urls,
        "created_at": record.created_at.isoformat(),
    })


@router.get("/{company_id}/inspections")
async def list_inspections(
    company_id: uuid.UUID,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(
        select(func.count()).select_from(FieldInspectionRecord).where(
            FieldInspectionRecord.company_id == company_id
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        select(FieldInspectionRecord)
        .where(FieldInspectionRecord.company_id == company_id)
        .order_by(FieldInspectionRecord.inspected_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    records = result.scalars().all()

    items = [
        {
            "id": str(r.id),
            "admin_id": str(r.admin_id),
            "inspected_at": r.inspected_at.isoformat(),
            "result": r.result,
            "media_urls": r.media_urls,
            "created_at": r.created_at.isoformat(),
        }
        for r in records
    ]

    return success({
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
        },
    })
