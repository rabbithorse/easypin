from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, cast, String
from sqlalchemy.orm import selectinload
from typing import Optional, List
from app.database import get_db
from app.dependencies import get_current_c_user, get_current_c_user_optional
from app.models.user import User, JobPreference, JobFavorite
from app.models.job import Job
from app.models.company import Company
from app.models.enums import JobStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["C端-职位"])


def _json_array_contains(column, value: str):
    # SQLite-compatible "JSON array contains value" check. SQLite doesn't support
    # the JSON `@>`/`.contains()` operator, so match the quote-bounded enum value
    # as a substring of the stored JSON text. Safe for these short enum values.
    return cast(column, String).like(f'%"{value}"%')


def _job_to_dict(job: Job, company: Company = None) -> dict:
    return {
        "id": str(job.id),
        "company_id": str(job.company_id),
        "title": job.title,
        "salary_min": job.salary_min,
        "salary_max": job.salary_max,
        "salary_negotiable": job.salary_negotiable,
        "city": job.city,
        "remote_ok": job.remote_ok,
        "description": job.description,
        "accessibility_support": job.accessibility_support,
        "disability_types": job.disability_types,
        "disability_levels": job.disability_levels,
        "education_required": job.education_required,
        "experience_required": job.experience_required,
        "skill_tags": job.skill_tags,
        "status": job.status.value,
        "created_at": job.created_at.isoformat(),
        "company_name": company.name if company else None,
        "company_logo": company.logo_url if company else None,
        "company_trust_score": company.trust_score if company else None,
    }


@router.get("")
async def list_jobs(
    city: Optional[str] = Query(None),
    salary_min: Optional[int] = Query(None),
    salary_max: Optional[int] = Query(None),
    disability_types: Optional[str] = Query(None, description="逗号分隔"),
    accessibility_support: Optional[str] = Query(None, description="逗号分隔"),
    education: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    remote_ok: Optional[bool] = Query(None),
    sort: Optional[str] = Query(None, description="latest | salary"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    conditions = [Job.status == JobStatus.ACTIVE]

    if city:
        conditions.append(or_(Job.city == city, Job.remote_ok == True))
    if remote_ok is not None:
        conditions.append(Job.remote_ok == remote_ok)
    if salary_min is not None:
        conditions.append(
            or_(Job.salary_max >= salary_min, Job.salary_negotiable == True)
        )
    if salary_max is not None:
        conditions.append(
            or_(Job.salary_min <= salary_max, Job.salary_negotiable == True)
        )
    if keyword:
        like_kw = f"%{keyword}%"
        conditions.append(
            or_(Job.title.ilike(like_kw), Job.description.ilike(like_kw))
        )
    if accessibility_support:
        vals = [v for v in accessibility_support.split(',') if v]
        if vals:
            # jobs that offer any of the selected accessibility facilities
            conditions.append(or_(*[_json_array_contains(Job.accessibility_support, v) for v in vals]))
    if disability_types:
        vals = [v for v in disability_types.split(',') if v]
        if vals:
            # jobs that accept any of the selected disability types
            conditions.append(or_(*[_json_array_contains(Job.disability_types, v) for v in vals]))
    if education:
        # jobs requiring this education, or jobs with no education restriction
        conditions.append(or_(Job.education_required == education, Job.education_required.is_(None)))

    count_result = await db.execute(
        select(func.count()).select_from(Job).where(and_(*conditions))
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Job, Company)
        .join(Company, Job.company_id == Company.id)
        .where(and_(*conditions))
        .order_by(
            func.coalesce(Job.salary_max, Job.salary_min).desc()
            if sort == "salary"
            else Job.created_at.desc()
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [_job_to_dict(job, company) for job, company in rows]

    return success({
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
        },
    })


@router.get("/recommend")
async def recommend_jobs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_c_user),
    db: AsyncSession = Depends(get_db),
):
    # Load user preference
    pref_result = await db.execute(
        select(JobPreference).where(JobPreference.user_id == current_user.id)
    )
    pref = pref_result.scalar_one_or_none()

    conditions = [Job.status == JobStatus.ACTIVE]

    if pref:
        if pref.city:
            conditions.append(or_(Job.city == pref.city, Job.remote_ok == True))
        if pref.salary_min:
            conditions.append(
                or_(Job.salary_max >= pref.salary_min, Job.salary_negotiable == True)
            )
        if pref.salary_max:
            conditions.append(
                or_(Job.salary_min <= pref.salary_max, Job.salary_negotiable == True)
            )

    # Filter by user disability types if set
    if current_user.disability_types:
        # jobs that accept any of user's disability types OR have no restriction
        conditions.append(
            or_(
                Job.disability_types == None,
                *[
                    _json_array_contains(Job.disability_types, dt)
                    for dt in current_user.disability_types
                ],
            )
        )

    count_result = await db.execute(
        select(func.count()).select_from(Job).where(and_(*conditions))
    )
    total = count_result.scalar()

    # 推荐排序：优先匹配用户期望行业/职位方向（industries），
    # 其次按企业信任分和创建时间，让推荐结果与"最新"列表区分开
    industries = [i for i in (pref.industries or []) if i] if pref else []
    if industries:
        industry_match = or_(
            *[
                or_(
                    Job.title.ilike(f"%{ind}%"),
                    Job.description.ilike(f"%{ind}%"),
                    cast(Job.skill_tags, String).ilike(f'%"{ind}"%'),
                )
                for ind in industries
            ]
        )
        order_clause = [
            industry_match.desc(),          # 匹配期望行业的排前面
            Company.trust_score.desc(),
            Job.created_at.desc(),
        ]
    else:
        order_clause = [Company.trust_score.desc(), Job.created_at.desc()]

    result = await db.execute(
        select(Job, Company)
        .join(Company, Job.company_id == Company.id)
        .where(and_(*conditions))
        .order_by(*order_clause)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [_job_to_dict(job, company) for job, company in rows]

    return success({
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
        },
    })


@router.get("/search")
async def search_jobs(
    q: Optional[str] = Query(None, min_length=1),
    keyword: Optional[str] = Query(None, min_length=1),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    # Accept both `q` and `keyword` — the miniprogram client sends `keyword`.
    term = (q or keyword or "").strip()
    if not term:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="缺少搜索关键词")
    like_kw = f"%{term}%"
    conditions = [
        Job.status == JobStatus.ACTIVE,
        or_(
            Job.title.ilike(like_kw),
            Job.description.ilike(like_kw),
            Company.name.ilike(like_kw),  # 同时搜索公司名称
        ),
    ]

    count_result = await db.execute(
        select(func.count()).select_from(Job).where(and_(*conditions))
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Job, Company)
        .join(Company, Job.company_id == Company.id)
        .where(and_(*conditions))
        .order_by(Job.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = result.all()

    items = [_job_to_dict(job, company) for job, company in rows]

    return success({
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
        },
    })


@router.get("/{job_id}")
async def get_job_detail(
    job_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_c_user_optional),
):
    result = await db.execute(
        select(Job, Company)
        .join(Company, Job.company_id == Company.id)
        .where(Job.id == job_id, Job.status == JobStatus.ACTIVE)
    )
    row = result.one_or_none()
    if not row:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="职位不存在")

    job, company = row
    is_favorited = False
    if current_user:
        fav = await db.execute(
            select(JobFavorite).where(
                JobFavorite.user_id == current_user.id,
                JobFavorite.job_id == job_id,
            )
        )
        is_favorited = fav.scalar_one_or_none() is not None

    data = _job_to_dict(job, company)
    data["company_description"] = company.description
    data["company_accessibility_facilities"] = company.accessibility_facilities
    data["company_trust_score"] = company.trust_score
    data["is_favorited"] = is_favorited
    return success(data)
