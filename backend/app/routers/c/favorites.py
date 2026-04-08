from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.exc import IntegrityError
from app.database import get_db
from app.dependencies import get_current_c_user
from app.models.user import User, JobFavorite
from app.models.job import Job
from app.models.company import Company
from app.models.enums import JobStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["C端-收藏"])


@router.get("")
async def list_favorites(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(
        select(func.count()).select_from(JobFavorite).where(
            JobFavorite.user_id == current_user.id
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        select(JobFavorite, Job, Company)
        .join(Job, JobFavorite.job_id == Job.id)
        .join(Company, Job.company_id == Company.id)
        .where(JobFavorite.user_id == current_user.id)
        .order_by(JobFavorite.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [
        {
            "id": str(fav.id),
            "saved_at": fav.created_at.isoformat(),
            "job": {
                "id": str(job.id),
                "title": job.title,
                "city": job.city,
                "salary_min": job.salary_min,
                "salary_max": job.salary_max,
                "salary_negotiable": job.salary_negotiable,
                "status": job.status.value,
                "accessibility_support": job.accessibility_support,
            },
            "company": {
                "id": str(company.id),
                "name": company.name,
                "logo_url": company.logo_url,
            },
        }
        for fav, job, company in rows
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


@router.post("/{job_id}")
async def save_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify job exists
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在")

    fav = JobFavorite(user_id=current_user.id, job_id=job_id)
    db.add(fav)
    try:
        await db.commit()
        await db.refresh(fav)
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=400, detail="已收藏该职位")

    return success({"id": str(fav.id), "job_id": str(job_id), "saved": True})


@router.delete("/{job_id}")
async def unsave_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(JobFavorite).where(
            JobFavorite.user_id == current_user.id,
            JobFavorite.job_id == job_id,
        )
    )
    fav = result.scalar_one_or_none()
    if not fav:
        raise HTTPException(status_code=404, detail="未收藏该职位")

    await db.delete(fav)
    await db.commit()
    return success({"job_id": str(job_id), "saved": False})
