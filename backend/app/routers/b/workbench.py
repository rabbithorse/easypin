from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from datetime import datetime, timedelta
from app.database import get_db
from app.dependencies import get_current_b_user
from app.models.company import CompanyUser
from app.models.job import Job
from app.models.application import Application
from app.models.enums import JobStatus, ApplicationStatus
from app.schemas.common import success

router = APIRouter(tags=["B端-工作台"])


@router.get("/stats")
async def get_stats(
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    company_id = b_user.company_id
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)

    # Job counts
    total_jobs = (await db.execute(
        select(func.count()).select_from(Job).where(Job.company_id == company_id)
    )).scalar()

    active_jobs = (await db.execute(
        select(func.count()).select_from(Job).where(
            Job.company_id == company_id, Job.status == JobStatus.ACTIVE
        )
    )).scalar()

    pending_jobs = (await db.execute(
        select(func.count()).select_from(Job).where(
            Job.company_id == company_id, Job.status == JobStatus.PENDING
        )
    )).scalar()

    # Application counts
    total_apps = (await db.execute(
        select(func.count()).select_from(Application).where(
            Application.company_id == company_id
        )
    )).scalar()

    new_apps = (await db.execute(
        select(func.count()).select_from(Application).where(
            Application.company_id == company_id,
            Application.created_at >= week_ago,
        )
    )).scalar()

    pending_apps = (await db.execute(
        select(func.count()).select_from(Application).where(
            Application.company_id == company_id,
            Application.status == ApplicationStatus.APPLIED,
        )
    )).scalar()

    hired_apps = (await db.execute(
        select(func.count()).select_from(Application).where(
            Application.company_id == company_id,
            Application.status == ApplicationStatus.HIRED,
        )
    )).scalar()

    # Recent applications (last 5)
    result = await db.execute(
        select(Application)
        .where(Application.company_id == company_id)
        .order_by(Application.created_at.desc())
        .limit(5)
    )
    recent_apps_raw = result.scalars().all()
    from app.models.user import User
    from app.models.job import Job as JobModel

    recent_apps = []
    for app in recent_apps_raw:
        user_result = await db.execute(select(User).where(User.id == app.user_id))
        user = user_result.scalar_one_or_none()
        job_result = await db.execute(select(JobModel).where(JobModel.id == app.job_id))
        job = job_result.scalar_one_or_none()
        recent_apps.append({
            "id": str(app.id),
            "status": app.status.value,
            "created_at": app.created_at.isoformat(),
            "user_name": user.name if user else "未知",
            "job_title": job.title if job else "未知",
        })

    return success({
        "jobs": {
            "total": total_jobs,
            "active": active_jobs,
            "pending": pending_jobs,
        },
        "applications": {
            "total": total_apps,
            "new_this_week": new_apps,
            "pending_review": pending_apps,
            "hired": hired_apps,
        },
        "recent_applications": recent_apps,
    })
