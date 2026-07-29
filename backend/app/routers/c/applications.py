from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.dependencies import get_current_c_user
from app.models.user import User, UserResume
from app.models.job import Job
from app.models.company import Company
from app.models.application import Application, Interview
from app.models.message import Conversation
from app.models.enums import ApplicationStatus, JobStatus
from app.schemas.common import success
import uuid
import math
from datetime import datetime

router = APIRouter(tags=["C端-求职申请"])


class ApplyRequest(BaseModel):
    job_id: uuid.UUID


@router.post("")
async def apply_job(
    req: ApplyRequest,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    # Check job exists and is active
    job_result = await db.execute(
        select(Job).where(Job.id == req.job_id, Job.status == JobStatus.ACTIVE)
    )
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在或已关闭")

    # Check duplicate application
    existing_result = await db.execute(
        select(Application).where(
            Application.user_id == current_user.id,
            Application.job_id == req.job_id,
        )
    )
    if existing_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="已投递过该职位")

    application = Application(
        user_id=current_user.id,
        job_id=req.job_id,
        company_id=job.company_id,
    )
    db.add(application)
    await db.commit()
    await db.refresh(application)

    return success({
        "id": str(application.id),
        "job_id": str(application.job_id),
        "company_id": str(application.company_id),
        "status": application.status.value,
        "created_at": application.created_at.isoformat(),
    })


@router.get("")
async def list_applications(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = [Application.user_id == current_user.id]
    if status:
        try:
            conditions.append(Application.status == ApplicationStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态值")

    count_result = await db.execute(
        select(func.count()).select_from(Application).where(and_(*conditions))
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Application, Job, Company)
        .join(Job, Application.job_id == Job.id)
        .join(Company, Application.company_id == Company.id)
        .where(and_(*conditions))
        .order_by(Application.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    # Bulk-fetch related conversations and interviews to avoid N+1 queries.
    job_ids = [job.id for _app, job, _company in rows]
    app_ids = [app.id for app, _job, _company in rows]

    conv_map: dict[uuid.UUID, uuid.UUID] = {}
    if job_ids:
        conv_result = await db.execute(
            select(Conversation).where(
                Conversation.user_id == current_user.id,
                Conversation.job_id.in_(job_ids),
            )
        )
        for conv in conv_result.scalars().all():
            conv_map[conv.job_id] = conv.id

    interview_map: dict[uuid.UUID, datetime] = {}
    if app_ids:
        iv_result = await db.execute(
            select(Interview).where(Interview.application_id.in_(app_ids))
        )
        for iv in iv_result.scalars().all():
            interview_map[iv.application_id] = iv.scheduled_at

    items = [
        {
            "id": str(app.id),
            "status": app.status.value,
            "created_at": app.created_at.isoformat(),
            "updated_at": app.updated_at.isoformat(),
            # Flat fields consumed by the miniprogram applications page
            "job_id": str(job.id),
            "job_title": job.title,
            "company_id": str(company.id),
            "company_name": company.name,
            "company_logo": company.logo_url,
            "salary_min": job.salary_min,
            "salary_max": job.salary_max,
            "salary_negotiable": job.salary_negotiable,
            "city": job.city,
            "applied_at": app.created_at.isoformat(),
            "conversation_id": str(conv_map[job.id]) if job.id in conv_map else None,
            "interview_time": interview_map[app.id].isoformat() if app.id in interview_map else None,
            # Nested shape kept for other clients
            "job": {
                "id": str(job.id),
                "title": job.title,
                "city": job.city,
                "salary_min": job.salary_min,
                "salary_max": job.salary_max,
                "salary_negotiable": job.salary_negotiable,
            },
            "company": {
                "id": str(company.id),
                "name": company.name,
                "logo_url": company.logo_url,
            },
        }
        for app, job, company in rows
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


@router.get("/{app_id}")
async def get_application_detail(
    app_id: uuid.UUID,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application, Job, Company)
        .join(Job, Application.job_id == Job.id)
        .join(Company, Application.company_id == Company.id)
        .where(Application.id == app_id, Application.user_id == current_user.id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="申请不存在")

    app, job, company = row

    # Load interview if exists
    interview_result = await db.execute(
        select(Interview).where(Interview.application_id == app.id)
    )
    interview = interview_result.scalar_one_or_none()
    interview_data = None
    if interview:
        interview_data = {
            "id": str(interview.id),
            "type": interview.type.value,
            "scheduled_at": interview.scheduled_at.isoformat(),
            "location": interview.location,
            "meeting_link": interview.meeting_link,
            "status": interview.status.value,
            "accessibility_arrangement": interview.accessibility_arrangement,
        }

    return success({
        "id": str(app.id),
        "status": app.status.value,
        "note": app.note,
        "created_at": app.created_at.isoformat(),
        "updated_at": app.updated_at.isoformat(),
        "job": {
            "id": str(job.id),
            "title": job.title,
            "city": job.city,
            "salary_min": job.salary_min,
            "salary_max": job.salary_max,
            "salary_negotiable": job.salary_negotiable,
            "description": job.description,
            "accessibility_support": job.accessibility_support,
        },
        "company": {
            "id": str(company.id),
            "name": company.name,
            "logo_url": company.logo_url,
            "description": company.description,
        },
        "interview": interview_data,
    })


@router.delete("/{app_id}")
async def withdraw_application(
    app_id: uuid.UUID,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id, Application.user_id == current_user.id
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="申请不存在")

    if app.status not in (ApplicationStatus.APPLIED, ApplicationStatus.VIEWED):
        raise HTTPException(status_code=400, detail="当前状态不允许撤回申请")

    await db.delete(app)
    await db.commit()
    return success({"withdrawn": True})
