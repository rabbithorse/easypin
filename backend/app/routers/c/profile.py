from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.dependencies import get_current_c_user
from app.models.user import User, UserResume, WorkExperience, JobPreference, JobFavorite
from app.models.application import Application, Interview
from app.schemas.user import (
    BasicInfoUpdateRequest,
    ResumeUpdateRequest,
    WorkExperienceCreate,
    JobPreferenceUpdate,
    UserDetailOut,
)
from app.schemas.common import success
from app.services.upload import save_image, save_document
import uuid

router = APIRouter(tags=["C端-个人信息"])


@router.get("")
async def get_profile(
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User)
        .options(
            selectinload(User.resume).selectinload(UserResume.work_experiences),
            selectinload(User.preference),
        )
        .where(User.id == current_user.id)
    )
    user = result.scalar_one()

    resume_data = None
    if user.resume:
        resume_data = {
            "id": str(user.resume.id),
            "skills": user.resume.skills,
            "certificates": user.resume.certificates,
            "self_description": user.resume.self_description,
            "resume_file_url": user.resume.resume_file_url,
            "work_experiences": [
                {
                    "id": str(we.id),
                    "company_name": we.company_name,
                    "position": we.position,
                    "start_date": we.start_date.isoformat() if we.start_date else None,
                    "end_date": we.end_date.isoformat() if we.end_date else None,
                    "is_current": we.is_current,
                    "description": we.description,
                    "domain": we.domain,
                }
                for we in user.resume.work_experiences
            ],
        }

    preference_data = None
    if user.preference:
        pref = user.preference
        preference_data = {
            "industries": pref.industries,
            "salary_min": pref.salary_min,
            "salary_max": pref.salary_max,
            "work_type": pref.work_type,
            "city": pref.city,
            "remote_ok": pref.remote_ok,
            "accessibility_needs": pref.accessibility_needs,
            "education_requirement": pref.education_requirement,
            "company_size": pref.company_size,
            "resume_visible": pref.resume_visible,
            "disability_share_level": pref.disability_share_level,
            "notify_interview": pref.notify_interview,
            "notify_application": pref.notify_application,
            "notify_job_match": pref.notify_job_match,
        }

    return success({
        "user": UserDetailOut.model_validate(user).model_dump(),
        "resume": resume_data,
        "preference": preference_data,
    })


@router.get("/stats")
async def get_profile_stats(
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    async def count(model) -> int:
        result = await db.execute(
            select(func.count()).select_from(model).where(model.user_id == current_user.id)
        )
        return result.scalar() or 0

    return success({
        "applications": await count(Application),
        "favorites": await count(JobFavorite),
        "interviews": await count(Interview),
    })


@router.put("/basic")
async def update_basic_info(
    req: BasicInfoUpdateRequest,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    for field, value in req.model_dump(exclude_none=True).items():
        setattr(current_user, field, value)

    await db.commit()
    await db.refresh(current_user)
    return success(UserDetailOut.model_validate(current_user).model_dump())


@router.put("/resume")
async def update_resume(
    req: ResumeUpdateRequest,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(UserResume).where(UserResume.user_id == current_user.id))
    resume = result.scalar_one_or_none()

    if not resume:
        resume = UserResume(user_id=current_user.id)
        db.add(resume)

    for field, value in req.model_dump(exclude_none=True).items():
        setattr(resume, field, value)

    await db.commit()
    await db.refresh(resume)

    return success({
        "id": str(resume.id),
        "skills": resume.skills,
        "certificates": resume.certificates,
        "self_description": resume.self_description,
        "resume_file_url": resume.resume_file_url,
    })


@router.get("/preference")
async def get_preference(
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(JobPreference).where(JobPreference.user_id == current_user.id)
    )
    pref = result.scalar_one_or_none()
    if not pref:
        return success(None)

    return success({
        "industries": pref.industries,
        "salary_min": pref.salary_min,
        "salary_max": pref.salary_max,
        "work_type": pref.work_type,
        "city": pref.city,
        "remote_ok": pref.remote_ok,
        "accessibility_needs": pref.accessibility_needs,
        "education_requirement": pref.education_requirement,
        "company_size": pref.company_size,
        "resume_visible": pref.resume_visible,
        "disability_share_level": pref.disability_share_level,
        "notify_interview": pref.notify_interview,
        "notify_application": pref.notify_application,
        "notify_job_match": pref.notify_job_match,
    })


@router.put("/preference")
async def update_preference(
    req: JobPreferenceUpdate,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(JobPreference).where(JobPreference.user_id == current_user.id)
    )
    pref = result.scalar_one_or_none()

    if not pref:
        pref = JobPreference(user_id=current_user.id)
        db.add(pref)

    # Partial update: only set fields the client actually sent, so saving
    # privacy/notification settings won't wipe unrelated preference fields.
    for field, value in req.model_dump(exclude_unset=True).items():
        setattr(pref, field, value)

    await db.commit()
    await db.refresh(pref)

    return success({
        "industries": pref.industries,
        "salary_min": pref.salary_min,
        "salary_max": pref.salary_max,
        "work_type": pref.work_type,
        "city": pref.city,
        "remote_ok": pref.remote_ok,
        "accessibility_needs": pref.accessibility_needs,
        "education_requirement": pref.education_requirement,
        "company_size": pref.company_size,
        "resume_visible": pref.resume_visible,
        "disability_share_level": pref.disability_share_level,
        "notify_interview": pref.notify_interview,
        "notify_application": pref.notify_application,
        "notify_job_match": pref.notify_job_match,
    })


@router.post("/work-experiences")
async def add_work_experience(
    req: WorkExperienceCreate,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(UserResume).where(UserResume.user_id == current_user.id))
    resume = result.scalar_one_or_none()

    if not resume:
        resume = UserResume(user_id=current_user.id)
        db.add(resume)
        await db.flush()

    we = WorkExperience(resume_id=resume.id, **req.model_dump())
    db.add(we)
    await db.commit()
    await db.refresh(we)

    return success({
        "id": str(we.id),
        "company_name": we.company_name,
        "position": we.position,
        "start_date": we.start_date.isoformat(),
        "end_date": we.end_date.isoformat() if we.end_date else None,
        "is_current": we.is_current,
        "description": we.description,
        "domain": we.domain,
    })


@router.put("/work-experiences/{we_id}")
async def update_work_experience(
    we_id: uuid.UUID,
    req: WorkExperienceCreate,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(UserResume).where(UserResume.user_id == current_user.id))
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="简历不存在")

    we_result = await db.execute(
        select(WorkExperience).where(
            WorkExperience.id == we_id, WorkExperience.resume_id == resume.id
        )
    )
    we = we_result.scalar_one_or_none()
    if not we:
        raise HTTPException(status_code=404, detail="工作经历不存在")

    for field, value in req.model_dump().items():
        setattr(we, field, value)

    await db.commit()
    await db.refresh(we)

    return success({
        "id": str(we.id),
        "company_name": we.company_name,
        "position": we.position,
        "start_date": we.start_date.isoformat(),
        "end_date": we.end_date.isoformat() if we.end_date else None,
        "is_current": we.is_current,
        "description": we.description,
        "domain": we.domain,
    })


@router.delete("/work-experiences/{we_id}")
async def delete_work_experience(
    we_id: uuid.UUID,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(UserResume).where(UserResume.user_id == current_user.id))
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="简历不存在")

    we_result = await db.execute(
        select(WorkExperience).where(
            WorkExperience.id == we_id, WorkExperience.resume_id == resume.id
        )
    )
    we = we_result.scalar_one_or_none()
    if not we:
        raise HTTPException(status_code=404, detail="工作经历不存在")

    await db.delete(we)
    await db.commit()
    return success({"deleted": True})


@router.post("/submit")
async def submit_registration(
    request: Request,
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    req = await request.json()
    # Update basic user info
    fields = ['name', 'gender', 'education', 'school', 'id_card_no']
    for f in fields:
        if f in req:
            setattr(current_user, f, req[f])
    if 'age' in req:
        current_user.age = int(req['age']) if req['age'] else None
    if 'disability_types' in req:
        current_user.disability_types = req['disability_types']
    if 'disability_level' in req:
        current_user.disability_levels = [req['disability_level']]
    if 'id_card' in req:
        current_user.id_card_no = req['id_card']

    # Update resume
    result = await db.execute(select(UserResume).where(UserResume.user_id == current_user.id))
    resume = result.scalar_one_or_none()
    if not resume:
        resume = UserResume(user_id=current_user.id)
        db.add(resume)

    if 'skills' in req:
        resume.skills = req['skills']
    if 'special_skills' in req:
        existing = resume.skills or []
        resume.skills = list(set(existing + req['special_skills']))
    if 'certificates' in req:
        resume.certificates = req['certificates']
    if 'self_description' in req:
        resume.self_description = req['self_description']

    await db.commit()
    await db.refresh(current_user)

    from app.schemas.user import UserOut
    return success(UserOut.model_validate(current_user).model_dump())


@router.post("/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    url = await save_image(file, "avatars")
    current_user.avatar_url = url
    await db.commit()
    return success({"avatar_url": url})


@router.post("/cert-upload")
async def upload_cert(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    url = await save_document(file, "certs")
    current_user.disability_cert_url = url
    await db.commit()
    return success({"cert_url": url})
