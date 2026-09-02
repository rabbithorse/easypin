from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, update, case
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.dependencies import get_current_b_user
from app.models.company import CompanyUser
from app.models.user import User
from app.models.job import Job
from app.models.application import Application
from app.models.message import Conversation, Message, QuickPhrase
from app.models.enums import ApplicationStatus
from app.models.enums import MessageSenderType, MessageType, JobStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["B端-消息"])


class SendMessageRequest(BaseModel):
    content: str
    type: str = "TEXT"
    attachments: Optional[list] = None


class InitiateConversationRequest(BaseModel):
    user_id: Optional[uuid.UUID] = None
    job_id: Optional[uuid.UUID] = None
    application_id: Optional[uuid.UUID] = None


@router.get("")
async def list_conversations(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(
        select(func.count()).select_from(Conversation).where(
            Conversation.company_id == b_user.company_id
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Conversation, User, Job)
        .join(User, Conversation.user_id == User.id)
        .join(Job, Conversation.job_id == Job.id)
        .where(Conversation.company_id == b_user.company_id)
        .order_by(case((Conversation.last_message_at.is_(None), 1), else_=0), Conversation.last_message_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = []
    for conv, user, job in rows:
        last_msg_result = await db.execute(
            select(Message)
            .where(Message.conversation_id == conv.id)
            .order_by(Message.created_at.desc())
            .limit(1)
        )
        last_msg = last_msg_result.scalar_one_or_none()

        app_result = await db.execute(
            select(Application).where(
                Application.user_id == conv.user_id,
                Application.company_id == conv.company_id,
                Application.job_id == conv.job_id,
            )
        )
        app = app_result.scalar_one_or_none()

        items.append({
            "id": str(conv.id),
            "application_id": str(app.id) if app else None,
            "user": {
                "id": str(user.id),
                "name": user.name,
                "avatar_url": user.avatar_url,
            },
            "job": {"id": str(job.id), "title": job.title},
            "unread_count": conv.company_unread_count,
            "last_message": {
                "content": last_msg.content if last_msg else None,
                "type": last_msg.type.value if last_msg else None,
                "created_at": last_msg.created_at.isoformat() if last_msg else None,
            } if last_msg else None,
            "last_message_at": conv.last_message_at.isoformat() if conv.last_message_at else None,
        })

    return success({
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
        },
    })


@router.get("/{conv_id}/messages")
async def get_messages(
    conv_id: uuid.UUID,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    conv_result = await db.execute(
        select(Conversation).where(
            Conversation.id == conv_id,
            Conversation.company_id == b_user.company_id,
        )
    )
    conv = conv_result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="会话不存在")

    count_result = await db.execute(
        select(func.count()).select_from(Message).where(Message.conversation_id == conv_id)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conv_id)
        .order_by(Message.created_at.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    messages = result.scalars().all()

    # Mark user messages as read
    await db.execute(
        update(Message)
        .where(
            Message.conversation_id == conv_id,
            Message.sender_type == MessageSenderType.USER,
            Message.is_read == False,
        )
        .values(is_read=True)
    )
    await db.execute(
        update(Conversation)
        .where(Conversation.id == conv_id)
        .values(company_unread_count=0)
    )
    await db.commit()

    items = [
        {
            "id": str(msg.id),
            "sender_type": msg.sender_type.value,
            "sender_id": msg.sender_id,
            "type": msg.type.value,
            "content": msg.content,
            "attachments": msg.attachments,
            "is_read": msg.is_read,
            "created_at": msg.created_at.isoformat(),
        }
        for msg in messages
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


@router.post("/{conv_id}/messages")
async def send_message(
    conv_id: uuid.UUID,
    req: SendMessageRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    conv_result = await db.execute(
        select(Conversation).where(
            Conversation.id == conv_id,
            Conversation.company_id == b_user.company_id,
        )
    )
    conv = conv_result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="会话不存在")

    try:
        msg_type = MessageType(req.type)
    except ValueError:
        msg_type = MessageType.TEXT

    msg = Message(
        conversation_id=conv_id,
        sender_type=MessageSenderType.COMPANY,
        sender_id=str(b_user.id),
        type=msg_type,
        content=req.content,
        attachments=req.attachments,
    )
    db.add(msg)

    conv.last_message_at = datetime.utcnow()
    conv.user_unread_count = (conv.user_unread_count or 0) + 1

    await db.commit()
    await db.refresh(msg)

    return success({
        "id": str(msg.id),
        "sender_type": msg.sender_type.value,
        "sender_id": msg.sender_id,
        "type": msg.type.value,
        "content": msg.content,
        "attachments": msg.attachments,
        "created_at": msg.created_at.isoformat(),
    })


@router.post("/initiate")
async def initiate_conversation(
    req: InitiateConversationRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    user_id = req.user_id
    job_id = req.job_id

    # If application_id provided, resolve user_id and job_id from it
    if req.application_id:
        from app.models.application import Application
        app_result = await db.execute(
            select(Application).where(
                Application.id == req.application_id,
                Application.company_id == b_user.company_id,
            )
        )
        app = app_result.scalar_one_or_none()
        if not app:
            raise HTTPException(status_code=404, detail="申请不存在")
        user_id = app.user_id
        job_id = app.job_id

    if not user_id or not job_id:
        raise HTTPException(status_code=400, detail="需要提供 user_id+job_id 或 application_id")

    # Verify user exists
    user_result = await db.execute(select(User).where(User.id == user_id))
    user = user_result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    # Verify job belongs to company
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.company_id == b_user.company_id)
    )
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在")

    # Check if conversation already exists
    existing_result = await db.execute(
        select(Conversation).where(
            Conversation.user_id == user_id,
            Conversation.company_id == b_user.company_id,
            Conversation.job_id == job_id,
        )
    )
    existing = existing_result.scalar_one_or_none()
    if existing:
        return success({
            "id": str(existing.id),
            "already_exists": True,
        })

    conv = Conversation(
        user_id=user_id,
        company_id=b_user.company_id,
        job_id=job_id,
    )
    db.add(conv)
    await db.commit()
    await db.refresh(conv)

    return success({
        "id": str(conv.id),
        "already_exists": False,
        "user": {"id": str(user.id), "name": user.name},
        "job": {"id": str(job.id), "title": job.title},
    })
