from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, update, case
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.dependencies import get_current_c_user
from app.models.user import User
from app.models.company import Company
from app.models.job import Job
from app.models.message import Conversation, Message, QuickPhrase
from app.models.enums import MessageSenderType, MessageType
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["C端-消息"])


class SendMessageRequest(BaseModel):
    content: str
    type: str = "TEXT"
    attachments: Optional[list] = None


@router.get("")
async def list_conversations(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(
        select(func.count()).select_from(Conversation).where(
            Conversation.user_id == current_user.id
        )
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Conversation, Company, Job)
        .join(Company, Conversation.company_id == Company.id)
        .join(Job, Conversation.job_id == Job.id)
        .where(Conversation.user_id == current_user.id)
        .order_by(case((Conversation.last_message_at.is_(None), 1), else_=0), Conversation.last_message_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = []
    for conv, company, job in rows:
        # Get last message
        last_msg_result = await db.execute(
            select(Message)
            .where(Message.conversation_id == conv.id)
            .order_by(Message.created_at.desc())
            .limit(1)
        )
        last_msg = last_msg_result.scalar_one_or_none()

        items.append({
            "id": str(conv.id),
            "company": {"id": str(company.id), "name": company.name, "logo_url": company.logo_url},
            "job": {"id": str(job.id), "title": job.title},
            "unread_count": conv.user_unread_count,
            "last_message": {
                "content": last_msg.content if last_msg else None,
                "type": last_msg.type.value if last_msg else None,
                "created_at": last_msg.created_at.isoformat() if last_msg else None,
            } if last_msg else None,
            "last_message_at": conv.last_message_at.isoformat() if conv.last_message_at else None,
            "created_at": conv.created_at.isoformat(),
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
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    conv_result = await db.execute(
        select(Conversation).where(
            Conversation.id == conv_id, Conversation.user_id == current_user.id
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
        .order_by(Message.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    messages = result.scalars().all()

    # Mark company messages as read
    await db.execute(
        update(Message)
        .where(
            Message.conversation_id == conv_id,
            Message.sender_type == MessageSenderType.COMPANY,
            Message.is_read == False,
        )
        .values(is_read=True)
    )
    # Reset unread count
    await db.execute(
        update(Conversation)
        .where(Conversation.id == conv_id)
        .values(user_unread_count=0)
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
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    conv_result = await db.execute(
        select(Conversation).where(
            Conversation.id == conv_id, Conversation.user_id == current_user.id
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
        sender_type=MessageSenderType.USER,
        sender_id=str(current_user.id),
        type=msg_type,
        content=req.content,
        attachments=req.attachments,
    )
    db.add(msg)

    conv.last_message_at = datetime.utcnow()
    conv.company_unread_count = (conv.company_unread_count or 0) + 1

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


class InitiateRequest(BaseModel):
    job_id: uuid.UUID


@router.post("/initiate")
async def initiate_conversation(
    req: InitiateRequest,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    job_result = await db.execute(select(Job).where(Job.id == req.job_id))
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="职位不存在")

    existing_result = await db.execute(
        select(Conversation).where(
            Conversation.user_id == current_user.id,
            Conversation.job_id == req.job_id,
        )
    )
    existing = existing_result.scalar_one_or_none()
    if existing:
        return success({"id": str(existing.id), "already_exists": True})

    conv = Conversation(
        user_id=current_user.id,
        company_id=job.company_id,
        job_id=req.job_id,
    )
    db.add(conv)
    await db.commit()
    await db.refresh(conv)
    return success({"id": str(conv.id), "already_exists": False})


@router.get("/quick-phrases")
async def get_quick_phrases(
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(QuickPhrase)
        .where(QuickPhrase.owner_type == "PLATFORM")
        .order_by(QuickPhrase.sort_order.asc())
    )
    phrases = result.scalars().all()

    items = [
        {
            "id": str(p.id),
            "category": p.category,
            "content": p.content,
            "sort_order": p.sort_order,
        }
        for p in phrases
    ]
    return success(items)
