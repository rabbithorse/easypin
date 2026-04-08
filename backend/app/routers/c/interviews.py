from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.dependencies import get_current_c_user
from app.models.user import User
from app.models.application import Application, Interview
from app.models.job import Job
from app.models.company import Company
from app.models.enums import InterviewStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["C端-面试"])


class DeclineRequest(BaseModel):
    reason: Optional[str] = None


@router.get("")
async def list_interviews(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = [Interview.user_id == current_user.id]
    if status:
        try:
            conditions.append(Interview.status == InterviewStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态")

    count_result = await db.execute(
        select(func.count()).select_from(Interview).where(and_(*conditions))
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Interview, Job, Company)
        .join(Job, Interview.job_id == Job.id)
        .join(Company, Interview.company_id == Company.id)
        .where(and_(*conditions))
        .order_by(Interview.scheduled_at.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [
        {
            "id": str(iv.id),
            "type": iv.type.value,
            "scheduled_at": iv.scheduled_at.isoformat(),
            "location": iv.location,
            "meeting_link": iv.meeting_link,
            "status": iv.status.value,
            "accessibility_arrangement": iv.accessibility_arrangement,
            "job": {"id": str(job.id), "title": job.title},
            "company": {"id": str(company.id), "name": company.name, "logo_url": company.logo_url},
        }
        for iv, job, company in rows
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


@router.get("/{interview_id}")
async def get_interview_detail(
    interview_id: uuid.UUID,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Interview, Job, Company)
        .join(Job, Interview.job_id == Job.id)
        .join(Company, Interview.company_id == Company.id)
        .where(Interview.id == interview_id, Interview.user_id == current_user.id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="面试不存在")

    iv, job, company = row

    return success({
        "id": str(iv.id),
        "application_id": str(iv.application_id),
        "type": iv.type.value,
        "scheduled_at": iv.scheduled_at.isoformat(),
        "location": iv.location,
        "meeting_link": iv.meeting_link,
        "status": iv.status.value,
        "accessibility_arrangement": iv.accessibility_arrangement,
        "candidate_note": iv.candidate_note,
        "created_at": iv.created_at.isoformat(),
        "job": {
            "id": str(job.id),
            "title": job.title,
            "city": job.city,
        },
        "company": {
            "id": str(company.id),
            "name": company.name,
            "logo_url": company.logo_url,
        },
    })


@router.patch("/{interview_id}/confirm")
async def confirm_interview(
    interview_id: uuid.UUID,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Interview).where(
            Interview.id == interview_id, Interview.user_id == current_user.id
        )
    )
    iv = result.scalar_one_or_none()
    if not iv:
        raise HTTPException(status_code=404, detail="面试不存在")
    if iv.status != InterviewStatus.PENDING:
        raise HTTPException(status_code=400, detail="当前状态无法确认")

    iv.status = InterviewStatus.CONFIRMED
    await db.commit()
    await db.refresh(iv)

    return success({"id": str(iv.id), "status": iv.status.value})


@router.patch("/{interview_id}/decline")
async def decline_interview(
    interview_id: uuid.UUID,
    req: DeclineRequest,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Interview).where(
            Interview.id == interview_id, Interview.user_id == current_user.id
        )
    )
    iv = result.scalar_one_or_none()
    if not iv:
        raise HTTPException(status_code=404, detail="面试不存在")
    if iv.status not in (InterviewStatus.PENDING, InterviewStatus.CONFIRMED):
        raise HTTPException(status_code=400, detail="当前状态无法取消")

    iv.status = InterviewStatus.CANCELLED
    if req.reason:
        iv.candidate_note = req.reason

    await db.commit()
    await db.refresh(iv)

    return success({"id": str(iv.id), "status": iv.status.value})
