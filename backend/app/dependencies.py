import uuid as _uuid
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import jwt, JWTError
from app.config import settings
from app.database import get_db
from app.models.user import User
from app.models.company import CompanyUser
from app.models.admin import AdminUser, RolePermission, Permission

bearer_scheme = HTTPBearer()


def _decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="无效的认证令牌")


async def get_current_c_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = _decode_token(credentials.credentials)
    if payload.get("role") != "C":
        raise HTTPException(status_code=403, detail="权限不足")
    user_id = _uuid.UUID(payload.get("sub"))
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="用户不存在")
    if user.status.value == "BANNED":
        raise HTTPException(status_code=403, detail="账号已被封禁")
    return user


async def get_current_b_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> CompanyUser:
    payload = _decode_token(credentials.credentials)
    if payload.get("role") != "B":
        raise HTTPException(status_code=403, detail="权限不足")
    user_id = _uuid.UUID(payload.get("sub"))
    result = await db.execute(select(CompanyUser).where(CompanyUser.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="用户不存在")
    return user


async def get_current_p_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> AdminUser:
    payload = _decode_token(credentials.credentials)
    if payload.get("role") != "P":
        raise HTTPException(status_code=403, detail="权限不足")
    user_id = _uuid.UUID(payload.get("sub"))
    result = await db.execute(select(AdminUser).where(AdminUser.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="管理员不存在")
    return user


def require_permission(permission_code: str):
    async def _check(
        admin: AdminUser = Depends(get_current_p_user),
        db: AsyncSession = Depends(get_db),
    ):
        if admin.is_super:
            return admin
        result = await db.execute(
            select(Permission)
            .join(RolePermission, RolePermission.permission_id == Permission.id)
            .where(RolePermission.role_id == admin.role_id)
            .where(Permission.code == permission_code)
        )
        if not result.scalar_one_or_none():
            raise HTTPException(status_code=403, detail=f"缺少权限: {permission_code}")
        return admin

    return _check
