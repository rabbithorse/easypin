from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.company import Company, CompanyUser
from app.schemas.company import CompanyRegisterRequest, CompanyLoginRequest, CompanyOut
from app.schemas.common import success
from app.services.auth import hash_password, verify_password, create_access_token, create_refresh_token
from app.dependencies import get_current_b_user

router = APIRouter(tags=["B端-认证"])


@router.post("/register")
async def register(req: CompanyRegisterRequest, db: AsyncSession = Depends(get_db)):
    # Check phone uniqueness
    existing_result = await db.execute(
        select(CompanyUser).where(CompanyUser.phone == req.phone)
    )
    if existing_result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="手机号已注册")

    # Check credit code uniqueness
    if req.credit_code:
        credit_result = await db.execute(
            select(Company).where(Company.credit_code == req.credit_code)
        )
        if credit_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="统一社会信用代码已注册")

    company = Company(
        name=req.company_name,
        credit_code=req.credit_code,
    )
    db.add(company)
    await db.flush()

    company_user = CompanyUser(
        company_id=company.id,
        phone=req.phone,
        password_hash=hash_password(req.password),
        name=req.name,
        role="OWNER",
    )
    db.add(company_user)
    await db.commit()
    await db.refresh(company_user)
    await db.refresh(company)

    access_token = create_access_token(
        str(company_user.id), "B", {"company_id": str(company.id)}
    )
    refresh_token, _ = create_refresh_token(str(company_user.id), "B")

    return success({
        "user": {
            "id": str(company_user.id),
            "phone": company_user.phone,
            "name": company_user.name,
            "role": company_user.role,
        },
        "company": CompanyOut.model_validate(company).model_dump(),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    })


@router.post("/login")
async def login(req: CompanyLoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(CompanyUser).where(CompanyUser.phone == req.phone)
    )
    user = result.scalar_one_or_none()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="手机号或密码错误")

    company_result = await db.execute(
        select(Company).where(Company.id == user.company_id)
    )
    company = company_result.scalar_one()

    if company.status.value == "BANNED":
        raise HTTPException(status_code=403, detail="企业账号已被封禁")

    access_token = create_access_token(
        str(user.id), "B", {"company_id": str(company.id)}
    )
    refresh_token, _ = create_refresh_token(str(user.id), "B")

    return success({
        "user": {
            "id": str(user.id),
            "phone": user.phone,
            "name": user.name,
            "role": user.role,
        },
        "company": CompanyOut.model_validate(company).model_dump(),
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    })


@router.get("/me")
async def me(
    current_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    company_result = await db.execute(
        select(Company).where(Company.id == current_user.company_id)
    )
    company = company_result.scalar_one_or_none()
    return success({
        "user": {
            "id": str(current_user.id),
            "phone": current_user.phone,
            "name": current_user.name,
            "role": current_user.role,
        },
        "company": CompanyOut.model_validate(company).model_dump() if company else None,
    })
