from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional
from app.database import get_db
from app.dependencies import get_current_b_user
from app.models.company import Company, CompanyUser
from app.models.job import Job
from app.models.content import SensitiveWord
from app.models.enums import JobStatus, CompanyStatus
from app.schemas.job import JobCreateRequest, JobUpdateRequest, JobOut
from app.schemas.common import success
import math
import uuid

router = APIRouter(tags=["B端-职位管理"])


async def _check_sensitive(text: str, db: AsyncSession) -> bool:
    """Return True if text contains any sensitive word."""
    result = await db.execute(select(SensitiveWord))
    words = result.scalars().all()
    text_lower = text.lower()
    for word_obj in words:
        if word_obj.word.lower() in text_lower:
            return True
    return False


def _job_to_dict(job: Job) -> dict:
    return {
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
        "updated_at": job.updated_at.isoformat(),
    }


@router.get("")
async def list_my_jobs(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = [Job.company_id == b_user.company_id]
    if status:
        try:
            conditions.append(Job.status == JobStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态")

    count_result = await db.execute(
        select(func.count()).select_from(Job).where(and_(*conditions))
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Job)
        .where(and_(*conditions))
        .order_by(Job.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    jobs = result.scalars().all()

    return success({
        "items": [_job_to_dict(j) for j in jobs],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
        },
    })


@router.post("")
async def create_job(
    req: JobCreateRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    # Check company is active
    company_result = await db.execute(
        select(Company).where(Company.id == b_user.company_id)
    )
    company = company_result.scalar_one()
    if company.status != CompanyStatus.ACTIVE:
        raise HTTPException(status_code=403, detail="企业未审核通过，无法发布职位")

    # Check for sensitive words
    check_text = f"{req.title} {req.description or ''}"
    is_suspicious = await _check_sensitive(check_text, db)

    job = Job(
        company_id=b_user.company_id,
        title=req.title,
        salary_min=req.salary_min,
        salary_max=req.salary_max,
        salary_negotiable=req.salary_negotiable,
        city=req.city,
        remote_ok=req.remote_ok,
        description=req.description,
        accessibility_support=req.accessibility_support,
        disability_types=req.disability_types,
        disability_levels=req.disability_levels,
        education_required=req.education_required,
        experience_required=req.experience_required,
        skill_tags=req.skill_tags,
        status=JobStatus.PENDING,
        is_suspicious=is_suspicious,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)

    return success(_job_to_dict(job))


@router.get("/{job_id}")
async def get_job_detail(
    job_id: uuid.UUID,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.company_id == b_user.company_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在")
    return success(_job_to_dict(job))


@router.put("/{job_id}")
async def update_job(
    job_id: uuid.UUID,
    req: JobUpdateRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.company_id == b_user.company_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在")

    if job.status == JobStatus.CLOSED:
        raise HTTPException(status_code=400, detail="已关闭的职位无法编辑")

    # Re-check sensitive words on update
    check_text = f"{req.title} {req.description or ''}"
    is_suspicious = await _check_sensitive(check_text, db)

    for field, value in req.model_dump().items():
        setattr(job, field, value)
    job.is_suspicious = is_suspicious
    # Reset to pending on update
    job.status = JobStatus.PENDING
    job.audit_note = None

    await db.commit()
    await db.refresh(job)
    return success(_job_to_dict(job))


@router.delete("/{job_id}")
async def close_job(
    job_id: uuid.UUID,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.company_id == b_user.company_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在")

    job.status = JobStatus.CLOSED
    await db.commit()
    return success({"id": str(job_id), "status": "CLOSED"})
