from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from app.database import get_db
from app.models.admin import AdminUser, AuditLog
from app.schemas.common import success
from app.services.auth import hash_password, verify_password, create_access_token, create_refresh_token

router = APIRouter(tags=["P端-认证"])

DEFAULT_SUPER_USERNAME = "admin"
DEFAULT_SUPER_PASSWORD = "Admin@123456"


class AdminLoginRequest(BaseModel):
    username: str
    password: str


@router.post("/login")
async def admin_login(req: AdminLoginRequest, request: Request, db: AsyncSession = Depends(get_db)):
    # Seed superadmin if no admins exist
    count_result = await db.execute(select(func.count()).select_from(AdminUser))
    admin_count = count_result.scalar()

    if admin_count == 0:
        super_admin = AdminUser(
            username=DEFAULT_SUPER_USERNAME,
            password_hash=hash_password(DEFAULT_SUPER_PASSWORD),
            name="超级管理员",
            is_super=True,
        )
        db.add(super_admin)
        await db.commit()
        await db.refresh(super_admin)

    result = await db.execute(
        select(AdminUser).where(AdminUser.username == req.username)
    )
    admin = result.scalar_one_or_none()
    if not admin or not verify_password(req.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="用户名或密码错误")

    # Log login
    ip = request.client.host if request.client else None
    log = AuditLog(
        admin_id=admin.id,
        action="LOGIN",
        target_type="admin",
        target_id=str(admin.id),
        ip=ip,
    )
    db.add(log)
    await db.commit()

    access_token = create_access_token(str(admin.id), "P")
    refresh_token, _ = create_refresh_token(str(admin.id), "P")

    return success({
        "admin": {
            "id": str(admin.id),
            "username": admin.username,
            "name": admin.name,
            "is_super": admin.is_super,
            "role_id": str(admin.role_id) if admin.role_id else None,
        },
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    })
