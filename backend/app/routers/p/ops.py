from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser
from app.models.ops import FundParam, PushTask, Contract
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["P端-运营管理"])


class FundParamCreate(BaseModel):
    province: str
    city: str
    avg_wage: float
    levy_rate: float
    reduction_coefficient: float = 1.0
    policy_doc_url: Optional[str] = None


class FundParamUpdate(FundParamCreate):
    pass


class PushTaskCreate(BaseModel):
    title: str
    content: str
    audience_filter: dict
    has_voice: bool = False
    voice_url: Optional[str] = None
    scheduled_at: Optional[datetime] = None


# ---- Fund Params ----

@router.get("/fund-params")
async def list_fund_params(
    province: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if province:
        conditions.append(FundParam.province == province)
    if city:
        conditions.append(FundParam.city.ilike(f"%{city}%"))

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(FundParam).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(FundParam)
        .where(base_where)
        .order_by(FundParam.province, FundParam.city)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    params = result.scalars().all()

    items = [
        {
            "id": str(p.id),
            "province": p.province,
            "city": p.city,
            "avg_wage": p.avg_wage,
            "levy_rate": p.levy_rate,
            "reduction_coefficient": p.reduction_coefficient,
            "policy_doc_url": p.policy_doc_url,
            "updated_at": p.updated_at.isoformat(),
        }
        for p in params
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


@router.post("/fund-params")
async def create_fund_param(
    req: FundParamCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    # Check city uniqueness
    existing = await db.execute(
        select(FundParam).where(FundParam.city == req.city)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=f"城市 [{req.city}] 的参数已存在，请使用更新接口")

    param = FundParam(
        province=req.province,
        city=req.city,
        avg_wage=req.avg_wage,
        levy_rate=req.levy_rate,
        reduction_coefficient=req.reduction_coefficient,
        policy_doc_url=req.policy_doc_url,
        updated_by=admin.id,
    )
    db.add(param)
    await db.commit()
    await db.refresh(param)

    return success({
        "id": str(param.id),
        "province": param.province,
        "city": param.city,
        "avg_wage": param.avg_wage,
        "levy_rate": param.levy_rate,
    })


@router.put("/fund-params/{param_id}")
async def update_fund_param(
    param_id: uuid.UUID,
    req: FundParamUpdate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(FundParam).where(FundParam.id == param_id))
    param = result.scalar_one_or_none()
    if not param:
        raise HTTPException(status_code=404, detail="参数不存在")

    param.province = req.province
    param.city = req.city
    param.avg_wage = req.avg_wage
    param.levy_rate = req.levy_rate
    param.reduction_coefficient = req.reduction_coefficient
    param.policy_doc_url = req.policy_doc_url
    param.updated_by = admin.id

    await db.commit()
    await db.refresh(param)
    return success({"id": str(param.id), "city": param.city, "avg_wage": param.avg_wage})


@router.delete("/fund-params/{param_id}")
async def delete_fund_param(
    param_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(FundParam).where(FundParam.id == param_id))
    param = result.scalar_one_or_none()
    if not param:
        raise HTTPException(status_code=404, detail="参数不存在")

    await db.delete(param)
    await db.commit()
    return success({"deleted": True})


# ---- Push Tasks ----

@router.get("/push-tasks")
async def list_push_tasks(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if status:
        conditions.append(PushTask.status == status)

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(PushTask).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(PushTask)
        .where(base_where)
        .order_by(PushTask.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    tasks = result.scalars().all()

    items = [
        {
            "id": str(t.id),
            "title": t.title,
            "status": t.status,
            "has_voice": t.has_voice,
            "scheduled_at": t.scheduled_at.isoformat() if t.scheduled_at else None,
            "sent_at": t.sent_at.isoformat() if t.sent_at else None,
            "send_count": t.send_count,
            "reach_count": t.reach_count,
            "open_count": t.open_count,
            "created_at": t.created_at.isoformat(),
        }
        for t in tasks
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


@router.post("/push-tasks")
async def create_push_task(
    req: PushTaskCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    task = PushTask(
        title=req.title,
        content=req.content,
        audience_filter=req.audience_filter,
        has_voice=req.has_voice,
        voice_url=req.voice_url,
        scheduled_at=req.scheduled_at,
        status="SCHEDULED" if req.scheduled_at else "DRAFT",
        created_by=admin.id,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)

    return success({
        "id": str(task.id),
        "title": task.title,
        "status": task.status,
        "scheduled_at": task.scheduled_at.isoformat() if task.scheduled_at else None,
    })


@router.delete("/push-tasks/{task_id}")
async def delete_push_task(
    task_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(PushTask).where(PushTask.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="推送任务不存在")
    if task.status == "SENT":
        raise HTTPException(status_code=400, detail="已发送的推送任务无法删除")

    await db.delete(task)
    await db.commit()
    return success({"deleted": True})


# ---- Contracts ----

@router.get("/contracts")
async def list_contracts(
    user_id: Optional[uuid.UUID] = Query(None),
    company_id: Optional[uuid.UUID] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if user_id:
        conditions.append(Contract.user_id == user_id)
    if company_id:
        conditions.append(Contract.company_id == company_id)

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(Contract).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Contract)
        .where(base_where)
        .order_by(Contract.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    contracts = result.scalars().all()

    items = [
        {
            "id": str(c.id),
            "template_version": c.template_version,
            "user_id": str(c.user_id),
            "company_id": str(c.company_id),
            "job_id": str(c.job_id),
            "signed_at": c.signed_at.isoformat() if c.signed_at else None,
            "file_url": c.file_url,
            "created_at": c.created_at.isoformat(),
        }
        for c in contracts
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
