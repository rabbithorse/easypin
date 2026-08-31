from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser, AuditLog
from app.models.job import Job
from app.models.company import Company
from app.models.content import SensitiveWord
from app.models.enums import JobStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["P端-职位审核"])


class JobAuditRequest(BaseModel):
    action: str  # approve|reject|flag
    note: Optional[str] = None


class SensitiveWordCreate(BaseModel):
    word: str
    category: Optional[str] = None


@router.get("")
async def list_jobs(
    status: Optional[str] = Query(None),
    is_suspicious: Optional[bool] = Query(None),
    keyword: Optional[str] = Query(None),
    company_id: Optional[uuid.UUID] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if status:
        try:
            conditions.append(Job.status == JobStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态")
    if is_suspicious is not None:
        conditions.append(Job.is_suspicious == is_suspicious)
    if keyword:
        like_kw = f"%{keyword}%"
        conditions.append(or_(Job.title.ilike(like_kw), Job.description.ilike(like_kw)))
    if company_id:
        conditions.append(Job.company_id == company_id)

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(Job).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Job, Company)
        .join(Company, Job.company_id == Company.id)
        .where(base_where)
        .order_by(Job.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [
        {
            "id": str(job.id),
            "title": job.title,
            "salary_min": job.salary_min,
            "salary_max": job.salary_max,
            "salary_negotiable": job.salary_negotiable,
            "city": job.city,
            "remote_ok": job.remote_ok,
            "description": job.description,
            "accessibility_support": job.accessibility_support,
            "disability_types": job.disability_types,
            "disability_levels": job.disability_levels,
            "education_required": job.education_required,
            "experience_required": job.experience_required,
            "skill_tags": job.skill_tags,
            "status": job.status.value,
            "is_suspicious": job.is_suspicious,
            "audit_note": job.audit_note,
            "created_at": job.created_at.isoformat(),
            "company_id": str(company.id),
            "company_name": company.name,
            "company": {"id": str(company.id), "name": company.name, "trust_score": company.trust_score},
        }
        for job, company in rows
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


@router.get("/{job_id}")
async def get_job_detail(
    job_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Job, Company)
        .join(Company, Job.company_id == Company.id)
        .where(Job.id == job_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="职位不存在")

    job, company = row
    return success({
        "id": str(job.id),
        "company_id": str(job.company_id),
        "title": job.title,
        "salary_min": job.salary_min,
        "salary_max": job.salary_max,
        "salary_negotiable": job.salary_negotiable,
        "city": job.city,
        "remote_ok": job.remote_ok,
        "description": job.description,
        "accessibility_support": job.accessibility_support,
        "disability_types": job.disability_types,
        "disability_levels": job.disability_levels,
        "education_required": job.education_required,
        "experience_required": job.experience_required,
        "skill_tags": job.skill_tags,
        "status": job.status.value,
        "audit_note": job.audit_note,
        "is_suspicious": job.is_suspicious,
        "created_at": job.created_at.isoformat(),
        "company": {
            "id": str(company.id),
            "name": company.name,
            "trust_score": company.trust_score,
            "status": company.status.value,
        },
    })


@router.patch("/{job_id}/audit")
async def audit_job(
    job_id: uuid.UUID,
    req: JobAuditRequest,
    request: Request,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在")

    if req.action == "approve":
        job.status = JobStatus.ACTIVE
        job.audit_note = req.note
        job.is_suspicious = False
    elif req.action == "reject":
        job.status = JobStatus.CLOSED
        job.audit_note = req.note
    elif req.action == "flag":
        job.is_suspicious = True
        job.audit_note = req.note
    else:
        raise HTTPException(status_code=400, detail="无效的操作，支持: approve|reject|flag")

    ip = request.client.host if request.client else None
    log = AuditLog(
        admin_id=admin.id,
        action=f"JOB_AUDIT_{req.action.upper()}",
        target_type="job",
        target_id=str(job_id),
        detail={"action": req.action, "note": req.note},
        ip=ip,
    )
    db.add(log)
    await db.commit()

    return success({
        "id": str(job_id),
        "status": job.status.value,
        "is_suspicious": job.is_suspicious,
        "audit_note": job.audit_note,
    })


@router.get("/sensitive-words")
async def list_sensitive_words(
    keyword: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if keyword:
        conditions.append(SensitiveWord.word.ilike(f"%{keyword}%"))

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(select(func.count()).select_from(SensitiveWord).where(base_where))
    total = count_result.scalar()

    result = await db.execute(
        select(SensitiveWord)
        .where(base_where)
        .order_by(SensitiveWord.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    words = result.scalars().all()

    items = [
        {"id": str(w.id), "word": w.word, "category": w.category, "created_at": w.created_at.isoformat()}
        for w in words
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


@router.post("/sensitive-words")
async def add_sensitive_word(
    req: SensitiveWordCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    # Check uniqueness
    existing = await db.execute(select(SensitiveWord).where(SensitiveWord.word == req.word))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="该敏感词已存在")

    word = SensitiveWord(word=req.word, category=req.category)
    db.add(word)
    await db.commit()
    await db.refresh(word)

    return success({"id": str(word.id), "word": word.word, "category": word.category})


@router.delete("/sensitive-words/{word_id}")
async def delete_sensitive_word(
    word_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(SensitiveWord).where(SensitiveWord.id == word_id))
    word = result.scalar_one_or_none()
    if not word:
        raise HTTPException(status_code=404, detail="敏感词不存在")

    await db.delete(word)
    await db.commit()
    return success({"deleted": True, "id": str(word_id)})
