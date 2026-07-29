from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from datetime import datetime, timedelta, date
from typing import Optional
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser
from app.models.user import User
from app.models.company import Company
from app.models.job import Job
from app.models.application import Application, Interview
from app.models.ops import Alert
from app.models.enums import JobStatus, AlertStatus
from app.schemas.common import success

router = APIRouter(tags=["P端-数据面板"])


@router.get("/stats")
async def get_stats(
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    total_users = (await db.execute(select(func.count()).select_from(User))).scalar()
    active_users_today = (
        await db.execute(
            select(func.count()).select_from(User).where(User.updated_at >= today_start)
        )
    ).scalar()
    new_companies_today = (
        await db.execute(
            select(func.count()).select_from(Company).where(Company.created_at >= today_start)
        )
    ).scalar()
    pending_jobs = (
        await db.execute(
            select(func.count()).select_from(Job).where(Job.status == JobStatus.PENDING)
        )
    ).scalar()
    total_applications = (
        await db.execute(select(func.count()).select_from(Application))
    ).scalar()
    interviews_today = (
        await db.execute(
            select(func.count()).select_from(Interview).where(
                Interview.scheduled_at >= today_start,
                Interview.scheduled_at < today_start + timedelta(days=1),
            )
        )
    ).scalar()
    total_companies = (await db.execute(select(func.count()).select_from(Company))).scalar()
    total_jobs = (await db.execute(select(func.count()).select_from(Job))).scalar()
    open_alerts = (
        await db.execute(
            select(func.count()).select_from(Alert).where(Alert.status == AlertStatus.OPEN)
        )
    ).scalar()

    return success({
        "total_users": total_users,
        "active_users_today": active_users_today,
        "new_companies_today": new_companies_today,
        "pending_jobs": pending_jobs,
        "total_applications": total_applications,
        "interviews_today": interviews_today,
        "total_companies": total_companies,
        "total_jobs": total_jobs,
        "open_alerts": open_alerts,
    })


@router.get("/trend")
async def get_trend(
    days: int = Query(7, ge=7, le=90),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = []
    today = date.today()

    for i in range(days - 1, -1, -1):
        day = today - timedelta(days=i)
        day_start = datetime(day.year, day.month, day.day)
        day_end = day_start + timedelta(days=1)

        new_users = (
            await db.execute(
                select(func.count()).select_from(User).where(
                    User.created_at >= day_start, User.created_at < day_end
                )
            )
        ).scalar()

        new_applications = (
            await db.execute(
                select(func.count()).select_from(Application).where(
                    Application.created_at >= day_start, Application.created_at < day_end
                )
            )
        ).scalar()

        new_jobs = (
            await db.execute(
                select(func.count()).select_from(Job).where(
                    Job.created_at >= day_start, Job.created_at < day_end
                )
            )
        ).scalar()

        result.append({
            "date": day.isoformat(),
            "new_users": new_users,
            "new_applications": new_applications,
            "new_jobs": new_jobs,
        })

    return success(result)


@router.get("/alerts")
async def get_alerts(
    status: Optional[str] = Query(None),
    level: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    from app.models.enums import AlertLevel
    import math

    conditions = []
    if status:
        try:
            conditions.append(Alert.status == AlertStatus(status))
        except ValueError:
            pass
    if level:
        try:
            conditions.append(Alert.level == AlertLevel(level))
        except ValueError:
            pass

    from sqlalchemy import and_
    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(Alert).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Alert)
        .where(base_where)
        .order_by(Alert.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    alerts = result.scalars().all()

    items = [
        {
            "id": str(a.id),
            "level": a.level.value,
            "type": a.type,
            "title": a.title,
            "target_type": a.target_type,
            "target_id": a.target_id,
            "status": a.status.value,
            "detail": a.detail,
            "handler_id": str(a.handler_id) if a.handler_id else None,
            "handler_note": a.handler_note,
            "handled_at": a.handled_at.isoformat() if a.handled_at else None,
            "created_at": a.created_at.isoformat(),
        }
        for a in alerts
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


@router.get("/recent-activities")
async def get_recent_activities(
    limit: int = Query(10, ge=1, le=50),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AuditLog, AdminUser.name.label("admin_name"))
        .join(AdminUser, AuditLog.admin_id == AdminUser.id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    rows = result.all()

    action_map = {
        "LOGIN": ("登录系统", "primary"),
        "APPROVE_COMPANY": ("审核通过企业", "success"),
        "REJECT_COMPANY": ("驳回企业审核", "danger"),
        "APPROVE_JOB": ("审核通过岗位", "success"),
        "REJECT_JOB": ("驳回岗位审核", "danger"),
        "BAN_USER": ("封禁用户", "danger"),
        "UNBAN_USER": ("解封用户", "warning"),
        "UPDATE_TRUST_SCORE": ("调整企业信用分", "warning"),
        "HANDLE_ALERT": ("处理预警", "warning"),
    }

    items = []
    for log, admin_name in rows:
        label, atype = action_map.get(log.action, (log.action, "info"))
        items.append({
            "time": log.created_at.strftime("%m-%d %H:%M"),
            "content": f"{admin_name} {label}",
            "type": atype,
        })

    return success(items)
