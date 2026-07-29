from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.dependencies import get_current_b_user
from app.models.company import CompanyUser
from app.models.user import User, UserResume, WorkExperience
from app.models.job import Job
from app.models.application import Application, Interview
from app.models.message import Conversation, Message
from app.models.enums import ApplicationStatus, InterviewType, InterviewStatus, MessageSenderType, MessageType
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["B端-申请管理"])


class UpdateStatusRequest(BaseModel):
    status: str
    note: Optional[str] = None


class SetLabelRequest(BaseModel):
    label: str


class ScheduleInterviewRequest(BaseModel):
    type: str = "ONSITE"
    scheduled_at: datetime
    location: Optional[str] = None
    meeting_link: Optional[str] = None
    accessibility_arrangement: Optional[str] = None


@router.get("")
async def list_applications(
    job_id: Optional[uuid.UUID] = Query(None),
    status: Optional[str] = Query(None),
    statuses: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    education: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import or_
    conditions = [Application.company_id == b_user.company_id]
    if job_id:
        conditions.append(Application.job_id == job_id)
    # 支持单个 status 或逗号分隔的 statuses
    status_str = statuses or status
    if status_str:
        status_list = [s.strip() for s in status_str.split(',') if s.strip()]
        valid = []
        for s in status_list:
            try:
                valid.append(ApplicationStatus(s))
            except ValueError:
                pass
        if valid:
            conditions.append(Application.status.in_(valid))
    # 日期筛选（兼容两种参数名）
    df = date_from or start_date
    dt = date_to or end_date
    if df:
        conditions.append(Application.created_at >= datetime.fromisoformat(df))
    if dt:
        conditions.append(Application.created_at <= datetime.fromisoformat(dt))
    # 姓名关键词搜索
    if keyword:
        conditions.append(User.name.ilike(f'%{keyword}%'))
    # 学历筛选
    if education:
        conditions.append(User.education == education)

    count_result = await db.execute(
        select(func.count()).select_from(Application).where(and_(*conditions))
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Application, User, Job)
        .join(User, Application.user_id == User.id)
        .join(Job, Application.job_id == Job.id)
        .where(and_(*conditions))
        .order_by(Application.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [
        {
            "id": str(app.id),
            "status": app.status.value,
            "label": app.label,
            "created_at": app.created_at.isoformat(),
            "updated_at": app.updated_at.isoformat(),
            "user": {
                "id": str(user.id),
                "name": user.name,
                "gender": user.gender,
                "age": user.age,
                "education": user.education,
                "disability_types": user.disability_types,
                "avatar_url": user.avatar_url,
            },
            "job": {
                "id": str(job.id),
                "title": job.title,
            },
        }
        for app, user, job in rows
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
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application, User, Job)
        .join(User, Application.user_id == User.id)
        .join(Job, Application.job_id == Job.id)
        .where(Application.id == app_id, Application.company_id == b_user.company_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="申请不存在")

    app, user, job = row

    # Mark as viewed
    if app.status == ApplicationStatus.APPLIED:
        app.status = ApplicationStatus.VIEWED
        await db.commit()

    # Load resume
    resume_data = None
    resume_result = await db.execute(
        select(UserResume)
        .options(selectinload(UserResume.work_experiences))
        .where(UserResume.user_id == user.id)
    )
    resume = resume_result.scalar_one_or_none()
    if resume:
        resume_data = {
            "skills": resume.skills,
            "certificates": resume.certificates,
            "self_description": resume.self_description,
            "resume_file_url": resume.resume_file_url,
            "work_experiences": [
                {
                    "id": str(we.id),
                    "company_name": we.company_name,
                    "position": we.position,
                    "start_date": we.start_date.isoformat(),
                    "end_date": we.end_date.isoformat() if we.end_date else None,
                    "is_current": we.is_current,
                    "description": we.description,
                    "domain": we.domain,
                }
                for we in resume.work_experiences
            ],
        }

    # Load interview
    interview_data = None
    iv_result = await db.execute(
        select(Interview).where(Interview.application_id == app.id)
    )
    iv = iv_result.scalar_one_or_none()
    if iv:
        interview_data = {
            "id": str(iv.id),
            "type": iv.type.value,
            "scheduled_at": iv.scheduled_at.isoformat(),
            "location": iv.location,
            "meeting_link": iv.meeting_link,
            "status": iv.status.value,
            "accessibility_arrangement": iv.accessibility_arrangement,
            "hr_note": iv.hr_note,
        }

    return success({
        "id": str(app.id),
        "status": app.status.value,
        "label": app.label,
        "note": app.note,
        "created_at": app.created_at.isoformat(),
        "user": {
            "id": str(user.id),
            "name": user.name,
            "phone": user.phone,
            "gender": user.gender,
            "age": user.age,
            "education": user.education,
            "school": user.school,
            "disability_types": user.disability_types,
            "disability_levels": user.disability_levels,
            "disability_cert_url": user.disability_cert_url,
            "avatar_url": user.avatar_url,
            "employment_status": user.employment_status,
        },
        "job": {
            "id": str(job.id),
            "title": job.title,
            "city": job.city,
        },
        "resume": resume_data,
        "interview": interview_data,
    })


@router.patch("/{app_id}/status")
async def update_status(
    app_id: uuid.UUID,
    req: UpdateStatusRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id, Application.company_id == b_user.company_id
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="申请不存在")

    try:
        new_status = ApplicationStatus(req.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="无效的状态值")

    app.status = new_status
    if req.note:
        app.note = req.note

    # 状态变为 HIRED 时，在会话中发系统消息通知候选人
    if new_status == ApplicationStatus.HIRED:
        conv_result = await db.execute(
            select(Conversation).where(
                Conversation.user_id == app.user_id,
                Conversation.company_id == app.company_id,
                Conversation.job_id == app.job_id,
            )
        )
        conv = conv_result.scalar_one_or_none()
        if conv:
            note_text = f"（附言：{req.note}）" if req.note else ""
            msg = Message(
                conversation_id=conv.id,
                sender_type=MessageSenderType.COMPANY,
                sender_id=str(b_user.id),
                type=MessageType.TEXT,
                content=f"🎉 恭喜您！我们很高兴地通知您，您已通过面试，收到录用邀请。请尽快与我们确认入职意向。{note_text}",
            )
            db.add(msg)
            conv.last_message_at = datetime.utcnow()
            conv.user_unread_count = (conv.user_unread_count or 0) + 1

    await db.commit()
    await db.refresh(app)
    return success({"id": str(app.id), "status": app.status.value})


@router.patch("/{app_id}/label")
async def set_label(
    app_id: uuid.UUID,
    req: SetLabelRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id, Application.company_id == b_user.company_id
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="申请不存在")

    app.label = req.label
    await db.commit()
    return success({"id": str(app.id), "label": app.label})


@router.post("/{app_id}/interview")
async def schedule_interview(
    app_id: uuid.UUID,
    req: ScheduleInterviewRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id, Application.company_id == b_user.company_id
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="申请不存在")

    # Check no existing interview
    iv_result = await db.execute(
        select(Interview).where(Interview.application_id == app_id)
    )
    if iv_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="已安排面试")

    try:
        iv_type = InterviewType(req.type)
    except ValueError:
        iv_type = InterviewType.ONSITE

    iv = Interview(
        application_id=app_id,
        user_id=app.user_id,
        company_id=app.company_id,
        job_id=app.job_id,
        type=iv_type,
        scheduled_at=req.scheduled_at,
        location=req.location,
        meeting_link=req.meeting_link,
        accessibility_arrangement=req.accessibility_arrangement,
    )
    db.add(iv)
    app.status = ApplicationStatus.INTERVIEW

    # 在会话中发面试通知消息
    conv_result = await db.execute(
        select(Conversation).where(
            Conversation.user_id == app.user_id,
            Conversation.company_id == app.company_id,
            Conversation.job_id == app.job_id,
        )
    )
    conv = conv_result.scalar_one_or_none()
    if conv:
        type_label = {"ONSITE": "现场面试", "VIDEO": "视频面试", "PHONE": "电话面试"}.get(iv_type.value, "面试")
        time_str = req.scheduled_at.strftime("%Y年%m月%d日 %H:%M")
        lines = [f"📅 面试邀请通知", f"面试类型：{type_label}", f"面试时间：{time_str}"]
        if req.location:
            lines.append(f"面试地点：{req.location}")
        if req.meeting_link:
            lines.append(f"会议链接：{req.meeting_link}")
        if req.accessibility_arrangement:
            lines.append(f"无障碍安排：{req.accessibility_arrangement}")
        msg = Message(
            conversation_id=conv.id,
            sender_type=MessageSenderType.COMPANY,
            sender_id=str(b_user.id),
            type=MessageType.TEXT,
            content="\n".join(lines),
        )
        db.add(msg)
        conv.last_message_at = datetime.utcnow()
        conv.user_unread_count = (conv.user_unread_count or 0) + 1

    await db.commit()
    await db.refresh(iv)

    return success({
        "id": str(iv.id),
        "type": iv.type.value,
        "scheduled_at": iv.scheduled_at.isoformat(),
        "location": iv.location,
        "status": iv.status.value,
    })
