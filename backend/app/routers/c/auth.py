from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.user import User, UserResume
from app.schemas.user import UserRegisterRequest, UserLoginRequest, UserOut
from app.schemas.common import success
from app.services.auth import hash_password, verify_password, create_access_token, create_refresh_token

router = APIRouter(tags=["C端-认证"])


@router.post("/register")
async def register(req: UserRegisterRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.phone == req.phone))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="手机号已注册")

    user = User(
        phone=req.phone,
        password_hash=hash_password(req.password),
        name=req.name,
    )
    db.add(user)
    await db.flush()

    resume = UserResume(user_id=user.id)
    db.add(resume)

    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(str(user.id), "C")
    refresh_token, _ = create_refresh_token(str(user.id), "C")

    return success({
        "user": UserOut.model_validate(user).model_dump(),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    })


@router.post("/login")
async def login(req: UserLoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.phone == req.phone))
    user = result.scalar_one_or_none()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="手机号或密码错误")
    if user.status.value == "BANNED":
        raise HTTPException(status_code=403, detail="账号已被封禁")

    access_token = create_access_token(str(user.id), "C")
    refresh_token, _ = create_refresh_token(str(user.id), "C")

    return success({
        "user": UserOut.model_validate(user).model_dump(),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    })
