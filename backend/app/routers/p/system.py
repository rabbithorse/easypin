from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel
from typing import Optional, List
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser, Role, Permission, RolePermission, AuditLog
from app.models.ops import DataDict
from app.schemas.common import success
from app.services.auth import hash_password
import uuid
import math

router = APIRouter(tags=["P端-系统管理"])


class RoleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    permission_ids: Optional[List[uuid.UUID]] = None


class PermissionCreate(BaseModel):
    code: str
    name: str
    resource: str
    action: str


class AdminUserCreate(BaseModel):
    username: str
    password: str
    name: str
    role_id: Optional[uuid.UUID] = None
    is_super: bool = False


class AdminUserUpdate(BaseModel):
    name: Optional[str] = None
    role_id: Optional[uuid.UUID] = None
    password: Optional[str] = None


class DataDictCreate(BaseModel):
    code: str
    name: str
    description: Optional[str] = None
    items: list
    is_active: bool = True


# ---- Roles ----

@router.get("/roles")
async def list_roles(
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Role).order_by(Role.created_at.asc()))
    roles = result.scalars().all()
    items = [
        {"id": str(r.id), "name": r.name, "description": r.description, "created_at": r.created_at.isoformat()}
        for r in roles
    ]
    return success(items)


@router.post("/roles")
async def create_role(
    req: RoleCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可创建角色")

    existing = await db.execute(select(Role).where(Role.name == req.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="角色名已存在")

    role = Role(name=req.name, description=req.description)
    db.add(role)
    await db.flush()

    if req.permission_ids:
        for perm_id in req.permission_ids:
            rp = RolePermission(role_id=role.id, permission_id=perm_id)
            db.add(rp)

    await db.commit()
    await db.refresh(role)
    return success({"id": str(role.id), "name": role.name})


@router.put("/roles/{role_id}/permissions")
async def set_role_permissions(
    role_id: uuid.UUID,
    permission_ids: List[uuid.UUID],
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可配置权限")

    result = await db.execute(select(Role).where(Role.id == role_id))
    role = result.scalar_one_or_none()
    if not role:
        raise HTTPException(status_code=404, detail="角色不存在")

    # Delete existing
    existing_result = await db.execute(
        select(RolePermission).where(RolePermission.role_id == role_id)
    )
    for rp in existing_result.scalars().all():
        await db.delete(rp)

    # Add new
    for perm_id in permission_ids:
        rp = RolePermission(role_id=role_id, permission_id=perm_id)
        db.add(rp)

    await db.commit()
    return success({"role_id": str(role_id), "permission_count": len(permission_ids)})


@router.delete("/roles/{role_id}")
async def delete_role(
    role_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可删除角色")

    result = await db.execute(select(Role).where(Role.id == role_id))
    role = result.scalar_one_or_none()
    if not role:
        raise HTTPException(status_code=404, detail="角色不存在")

    await db.delete(role)
    await db.commit()
    return success({"deleted": True})


# ---- Permissions ----

@router.get("/permissions")
async def list_permissions(
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Permission).order_by(Permission.resource, Permission.action))
    permissions = result.scalars().all()
    items = [
        {"id": str(p.id), "code": p.code, "name": p.name, "resource": p.resource, "action": p.action}
        for p in permissions
    ]
    return success(items)


@router.post("/permissions")
async def create_permission(
    req: PermissionCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可创建权限")

    existing = await db.execute(select(Permission).where(Permission.code == req.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="权限码已存在")

    perm = Permission(code=req.code, name=req.name, resource=req.resource, action=req.action)
    db.add(perm)
    await db.commit()
    await db.refresh(perm)
    return success({"id": str(perm.id), "code": perm.code, "name": perm.name})


@router.delete("/permissions/{perm_id}")
async def delete_permission(
    perm_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可删除权限")

    result = await db.execute(select(Permission).where(Permission.id == perm_id))
    perm = result.scalar_one_or_none()
    if not perm:
        raise HTTPException(status_code=404, detail="权限不存在")

    await db.delete(perm)
    await db.commit()
    return success({"deleted": True})


# ---- Admin Users ----

@router.get("/admins")
async def list_admins(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可查看管理员列表")

    count_result = await db.execute(select(func.count()).select_from(AdminUser))
    total = count_result.scalar()

    result = await db.execute(
        select(AdminUser)
        .order_by(AdminUser.created_at.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    admins = result.scalars().all()

    items = [
        {
            "id": str(a.id),
            "username": a.username,
            "name": a.name,
            "is_super": a.is_super,
            "role_id": str(a.role_id) if a.role_id else None,
            "created_at": a.created_at.isoformat(),
        }
        for a in admins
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


@router.post("/admins")
async def create_admin(
    req: AdminUserCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可创建管理员")

    existing = await db.execute(select(AdminUser).where(AdminUser.username == req.username))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="用户名已存在")

    new_admin = AdminUser(
        username=req.username,
        password_hash=hash_password(req.password),
        name=req.name,
        role_id=req.role_id,
        is_super=req.is_super,
    )
    db.add(new_admin)
    await db.commit()
    await db.refresh(new_admin)

    return success({
        "id": str(new_admin.id),
        "username": new_admin.username,
        "name": new_admin.name,
        "is_super": new_admin.is_super,
    })


@router.put("/admins/{admin_id}")
async def update_admin(
    admin_id: uuid.UUID,
    req: AdminUserUpdate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可修改管理员")

    result = await db.execute(select(AdminUser).where(AdminUser.id == admin_id))
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="管理员不存在")

    if req.name:
        target.name = req.name
    if req.role_id is not None:
        target.role_id = req.role_id
    if req.password:
        target.password_hash = hash_password(req.password)

    await db.commit()
    await db.refresh(target)
    return success({"id": str(target.id), "name": target.name})


@router.delete("/admins/{admin_id}")
async def delete_admin(
    admin_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可删除管理员")

    if admin.id == admin_id:
        raise HTTPException(status_code=400, detail="不能删除自己")

    result = await db.execute(select(AdminUser).where(AdminUser.id == admin_id))
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="管理员不存在")

    await db.delete(target)
    await db.commit()
    return success({"deleted": True})


# ---- Data Dictionary ----

@router.get("/data-dicts")
async def list_data_dicts(
    is_active: Optional[bool] = Query(None),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if is_active is not None:
        conditions.append(DataDict.is_active == is_active)

    base_where = and_(*conditions) if conditions else True

    result = await db.execute(
        select(DataDict).where(base_where).order_by(DataDict.code)
    )
    dicts = result.scalars().all()
    items = [
        {
            "id": str(d.id),
            "code": d.code,
            "name": d.name,
            "description": d.description,
            "items": d.items,
            "is_active": d.is_active,
            "updated_at": d.updated_at.isoformat(),
        }
        for d in dicts
    ]
    return success(items)


@router.post("/data-dicts")
async def create_data_dict(
    req: DataDictCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(DataDict).where(DataDict.code == req.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="字典码已存在")

    d = DataDict(**req.model_dump())
    db.add(d)
    await db.commit()
    await db.refresh(d)
    return success({"id": str(d.id), "code": d.code, "name": d.name})


@router.put("/data-dicts/{dict_id}")
async def update_data_dict(
    dict_id: uuid.UUID,
    req: DataDictCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(DataDict).where(DataDict.id == dict_id))
    d = result.scalar_one_or_none()
    if not d:
        raise HTTPException(status_code=404, detail="数据字典不存在")

    for field, value in req.model_dump().items():
        setattr(d, field, value)

    await db.commit()
    await db.refresh(d)
    return success({"id": str(d.id), "code": d.code})


@router.delete("/data-dicts/{dict_id}")
async def delete_data_dict(
    dict_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(DataDict).where(DataDict.id == dict_id))
    d = result.scalar_one_or_none()
    if not d:
        raise HTTPException(status_code=404, detail="数据字典不存在")

    await db.delete(d)
    await db.commit()
    return success({"deleted": True})


# ---- Audit Logs ----

@router.get("/audit-logs")
async def list_audit_logs(
    admin_id: Optional[uuid.UUID] = Query(None),
    action: Optional[str] = Query(None),
    target_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    if not admin.is_super:
        raise HTTPException(status_code=403, detail="仅超级管理员可查看审计日志")

    conditions = []
    if admin_id:
        conditions.append(AuditLog.admin_id == admin_id)
    if action:
        conditions.append(AuditLog.action.ilike(f"%{action}%"))
    if target_type:
        conditions.append(AuditLog.target_type == target_type)

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(AuditLog).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(AuditLog, AdminUser)
        .join(AdminUser, AuditLog.admin_id == AdminUser.id)
        .where(base_where)
        .order_by(AuditLog.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [
        {
            "id": str(log.id),
            "admin_id": str(log.admin_id),
            "admin_name": a.name,
            "action": log.action,
            "target_type": log.target_type,
            "target_id": log.target_id,
            "detail": log.detail,
            "ip": log.ip,
            "created_at": log.created_at.isoformat(),
        }
        for log, a in rows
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
