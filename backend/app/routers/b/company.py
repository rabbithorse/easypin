from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.dependencies import get_current_b_user
from app.models.company import Company, CompanyUser
from app.schemas.company import CompanyUpdateRequest, CompanyDetailOut
from app.schemas.common import success
from app.services.upload import save_image, save_document

router = APIRouter(tags=["B端-企业信息"])


async def _get_company(b_user: CompanyUser, db: AsyncSession) -> Company:
    result = await db.execute(select(Company).where(Company.id == b_user.company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="企业不存在")
    return company


@router.get("")
async def get_company_profile(
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    company = await _get_company(b_user, db)
    return success(CompanyDetailOut.model_validate(company).model_dump())


@router.put("")
async def update_company(
    req: CompanyUpdateRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    company = await _get_company(b_user, db)

    for field, value in req.model_dump(exclude_none=True).items():
        setattr(company, field, value)

    await db.commit()
    await db.refresh(company)
    return success(CompanyDetailOut.model_validate(company).model_dump())


@router.post("/logo")
async def upload_logo(
    file: UploadFile = File(...),
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    print(f"[upload_logo] called, filename={file.filename!r} content_type={file.content_type!r}", flush=True)
    company = await _get_company(b_user, db)
    url = await save_image(file, "logos")
    company.logo_url = url
    await db.commit()
    print(f"[upload_logo] done, url={url!r}", flush=True)
    return success({"logo_url": url})


@router.post("/license")
async def upload_business_license(
    file: UploadFile = File(...),
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    company = await _get_company(b_user, db)
    url = await save_document(file, "licenses")
    company.business_license_url = url
    await db.commit()
    return success({"business_license_url": url})
