from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser, AuditLog, SensitiveDataAccessLog
from app.models.user import User
from app.models.enums import UserStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["P端-用户管理"])


class StatusUpdateRequest(BaseModel):
    status: str
    reason: Optional[str] = None


class CertReviewRequest(BaseModel):
    approved: bool
    cert_no: Optional[str] = None
    cert_authority: Optional[str] = None
    reject_reason: Optional[str] = None


class EmploymentStatusRequest(BaseModel):
    employment_status: str  # UNEMPLOYED|EMPLOYED|STABLE


@router.get("")
async def list_users(
    status: Optional[str] = Query(None),
    disability_type: Optional[str] = Query(None),
    phone: Optional[str] = Query(None),
    name: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if status:
        try:
            conditions.append(User.status == UserStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态")
    if disability_type:
        conditions.append(User.disability_types.contains([disability_type]))
    if phone:
        conditions.append(User.phone.ilike(f"%{phone}%"))
    if name:
        conditions.append(User.name.ilike(f"%{name}%"))

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(User).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(User)
        .where(base_where)
        .order_by(User.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    users = result.scalars().all()

    items = [
        {
            "id": str(u.id),
            "phone": u.phone,
            "name": u.name,
            "gender": u.gender,
            "age": u.age,
            "education": u.education,
            "disability_types": u.disability_types,
            "status": u.status.value,
            "employment_status": u.employment_status,
            "avatar_url": u.avatar_url,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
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


@router.get("/{user_id}")
async def get_user_detail(
    user_id: uuid.UUID,
    request: Request,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    # Log sensitive data access
    ip = request.client.host if request.client else None
    log = SensitiveDataAccessLog(
        admin_id=admin.id,
        data_type="phone",
        target_type="user",
        target_id=str(user_id),
        ip=ip,
    )
    db.add(log)
    await db.commit()

    return success({
        "id": str(user.id),
        "phone": user.phone,
        "name": user.name,
        "gender": user.gender,
        "age": user.age,
        "education": user.education,
        "school": user.school,
        "disability_types": user.disability_types,
        "disability_levels": user.disability_levels,
        "id_card_no": user.id_card_no,
        "disability_cert_url": user.disability_cert_url,
        "disability_cert_no": user.disability_cert_no,
        "cert_authority": user.cert_authority,
        "cert_expiry": user.cert_expiry.isoformat() if user.cert_expiry else None,
        "avatar_url": user.avatar_url,
        "status": user.status.value,
        "employment_status": user.employment_status,
        "created_at": user.created_at.isoformat(),
        "updated_at": user.updated_at.isoformat(),
    })


@router.patch("/{user_id}/status")
async def update_user_status(
    user_id: uuid.UUID,
    req: StatusUpdateRequest,
    request: Request,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    try:
        new_status = UserStatus(req.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="无效的状态值")

    old_status = user.status.value
    user.status = new_status

    # Audit log
    ip = request.client.host if request.client else None
    log = AuditLog(
        admin_id=admin.id,
        action="UPDATE_USER_STATUS",
        target_type="user",
        target_id=str(user_id),
        detail={"from": old_status, "to": req.status, "reason": req.reason},
        ip=ip,
    )
    db.add(log)
    await db.commit()

    return success({"id": str(user_id), "status": user.status.value})


@router.patch("/{user_id}/cert-review")
async def review_cert(
    user_id: uuid.UUID,
    req: CertReviewRequest,
    request: Request,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    if req.approved:
        user.status = UserStatus.ACTIVE
        if req.cert_no:
            user.disability_cert_no = req.cert_no
        if req.cert_authority:
            user.cert_authority = req.cert_authority
    else:
        user.status = UserStatus.REJECTED

    ip = request.client.host if request.client else None
    log = AuditLog(
        admin_id=admin.id,
        action="CERT_REVIEW",
        target_type="user",
        target_id=str(user_id),
        detail={"approved": req.approved, "reject_reason": req.reject_reason},
        ip=ip,
    )
    db.add(log)
    await db.commit()

    return success({"id": str(user_id), "status": user.status.value, "approved": req.approved})


@router.patch("/{user_id}/employment")
async def update_employment_status(
    user_id: uuid.UUID,
    req: EmploymentStatusRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    if req.employment_status not in ("UNEMPLOYED", "EMPLOYED", "STABLE"):
        raise HTTPException(status_code=400, detail="无效的就业状态")

    user.employment_status = req.employment_status
    await db.commit()

    return success({"id": str(user_id), "employment_status": user.employment_status})
