from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser
from app.models.ops import ServiceTicket
from app.models.enums import TicketStatus, TicketSource, TicketType
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["P端-服务工单"])


class TicketAssignRequest(BaseModel):
    assignee_id: uuid.UUID


class TicketReplyRequest(BaseModel):
    reply: str
    resolved: bool = False


@router.get("")
async def list_tickets(
    status: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    urgency: Optional[str] = Query(None),
    assignee_id: Optional[uuid.UUID] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if status:
        try:
            conditions.append(ServiceTicket.status == TicketStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态")
    if source:
        try:
            conditions.append(ServiceTicket.source == TicketSource(source))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的来源")
    if type:
        try:
            conditions.append(ServiceTicket.type == TicketType(type))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的类型")
    if urgency:
        conditions.append(ServiceTicket.urgency == urgency)
    if assignee_id:
        conditions.append(ServiceTicket.assignee_id == assignee_id)

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(ServiceTicket).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(ServiceTicket)
        .where(base_where)
        .order_by(ServiceTicket.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    tickets = result.scalars().all()

    items = [
        {
            "id": str(t.id),
            "source": t.source.value,
            "type": t.type.value,
            "submitter_id": t.submitter_id,
            "submitter_type": t.submitter_type,
            "title": t.title,
            "urgency": t.urgency,
            "status": t.status.value,
            "assignee_id": str(t.assignee_id) if t.assignee_id else None,
            "created_at": t.created_at.isoformat(),
            "updated_at": t.updated_at.isoformat(),
        }
        for t in tickets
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


@router.get("/{ticket_id}")
async def get_ticket_detail(
    ticket_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ServiceTicket).where(ServiceTicket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="工单不存在")

    return success({
        "id": str(ticket.id),
        "source": ticket.source.value,
        "type": ticket.type.value,
        "submitter_id": ticket.submitter_id,
        "submitter_type": ticket.submitter_type,
        "title": ticket.title,
        "description": ticket.description,
        "attachments": ticket.attachments,
        "urgency": ticket.urgency,
        "status": ticket.status.value,
        "assignee_id": str(ticket.assignee_id) if ticket.assignee_id else None,
        "reply": ticket.reply,
        "resolved_at": ticket.resolved_at.isoformat() if ticket.resolved_at else None,
        "created_at": ticket.created_at.isoformat(),
        "updated_at": ticket.updated_at.isoformat(),
    })


@router.patch("/{ticket_id}/assign")
async def assign_ticket(
    ticket_id: uuid.UUID,
    req: TicketAssignRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ServiceTicket).where(ServiceTicket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="工单不存在")

    # Verify assignee exists
    assignee_result = await db.execute(select(AdminUser).where(AdminUser.id == req.assignee_id))
    if not assignee_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="受理人不存在")

    ticket.assignee_id = req.assignee_id
    if ticket.status == TicketStatus.PENDING:
        ticket.status = TicketStatus.PROCESSING

    await db.commit()
    await db.refresh(ticket)

    return success({
        "id": str(ticket.id),
        "assignee_id": str(ticket.assignee_id),
        "status": ticket.status.value,
    })


@router.patch("/{ticket_id}/reply")
async def reply_ticket(
    ticket_id: uuid.UUID,
    req: TicketReplyRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ServiceTicket).where(ServiceTicket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="工单不存在")

    ticket.reply = req.reply
    if req.resolved:
        ticket.status = TicketStatus.RESOLVED
        ticket.resolved_at = datetime.utcnow()
    else:
        ticket.status = TicketStatus.PROCESSING

    await db.commit()
    await db.refresh(ticket)

    return success({
        "id": str(ticket.id),
        "status": ticket.status.value,
        "reply": ticket.reply,
        "resolved_at": ticket.resolved_at.isoformat() if ticket.resolved_at else None,
    })


# Public endpoint to submit tickets (no auth - C/B users submit via their own sessions)
# This would be under c or b routers normally; here we provide a submit from P for admin testing

@router.post("")
async def create_ticket(
    source: str,
    type: str,
    submitter_id: str,
    submitter_type: str,
    title: str,
    description: str,
    urgency: str = "NORMAL",
    attachments: Optional[list] = None,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(get_current_p_user),
):
    try:
        ticket_source = TicketSource(source)
        ticket_type = TicketType(type)
    except ValueError:
        raise HTTPException(status_code=400, detail="无效的来源或类型")

    ticket = ServiceTicket(
        source=ticket_source,
        type=ticket_type,
        submitter_id=submitter_id,
        submitter_type=submitter_type,
        title=title,
        description=description,
        attachments=attachments,
        urgency=urgency,
    )
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)

    return success({"id": str(ticket.id), "status": ticket.status.value})
