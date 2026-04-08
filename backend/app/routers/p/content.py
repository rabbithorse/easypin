from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from pydantic import BaseModel
from typing import Optional, List
from app.database import get_db
from app.dependencies import get_current_p_user
from app.models.admin import AdminUser
from app.models.content import Article, Faq, RecommendStrategy
from app.models.enums import ContentType, ContentStatus
from app.schemas.common import success
import uuid
import math

router = APIRouter(tags=["P端-内容管理"])


class ArticleCreateRequest(BaseModel):
    type: str  # POLICY|COURSE
    title: str
    summary: Optional[str] = None
    body: str
    cover_url: Optional[str] = None
    tags: Optional[List[str]] = None
    status: str = "DRAFT"
    sort_order: int = 0


class ArticleUpdateRequest(ArticleCreateRequest):
    pass


class FaqCreateRequest(BaseModel):
    target_audience: str  # C|B|ALL
    category: str
    question: str
    answer: str
    sort_order: int = 0
    is_active: bool = True


class RecommendStrategyCreate(BaseModel):
    name: str
    type: str  # COMPANY_WEIGHT|JOB_WEIGHT
    condition: dict
    weight_delta: float
    is_active: bool = True


# ---- Articles ----

@router.get("/articles")
async def list_articles(
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if type:
        try:
            conditions.append(Article.type == ContentType(type))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的类型")
    if status:
        try:
            conditions.append(Article.status == ContentStatus(status))
        except ValueError:
            raise HTTPException(status_code=400, detail="无效的状态")
    if keyword:
        conditions.append(Article.title.ilike(f"%{keyword}%"))

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(Article).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Article)
        .where(base_where)
        .order_by(Article.sort_order.asc(), Article.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    articles = result.scalars().all()

    items = [
        {
            "id": str(a.id),
            "type": a.type.value,
            "title": a.title,
            "summary": a.summary,
            "cover_url": a.cover_url,
            "tags": a.tags,
            "status": a.status.value,
            "sort_order": a.sort_order,
            "view_count": a.view_count,
            "created_at": a.created_at.isoformat(),
            "updated_at": a.updated_at.isoformat(),
        }
        for a in articles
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


@router.post("/articles")
async def create_article(
    req: ArticleCreateRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        art_type = ContentType(req.type)
    except ValueError:
        raise HTTPException(status_code=400, detail="无效的内容类型")

    try:
        art_status = ContentStatus(req.status)
    except ValueError:
        art_status = ContentStatus.DRAFT

    article = Article(
        type=art_type,
        title=req.title,
        summary=req.summary,
        body=req.body,
        cover_url=req.cover_url,
        tags=req.tags,
        status=art_status,
        sort_order=req.sort_order,
        created_by=admin.id,
    )
    db.add(article)
    await db.commit()
    await db.refresh(article)

    return success({
        "id": str(article.id),
        "type": article.type.value,
        "title": article.title,
        "status": article.status.value,
        "created_at": article.created_at.isoformat(),
    })


@router.get("/articles/{article_id}")
async def get_article(
    article_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Article).where(Article.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="文章不存在")

    return success({
        "id": str(article.id),
        "type": article.type.value,
        "title": article.title,
        "summary": article.summary,
        "body": article.body,
        "cover_url": article.cover_url,
        "tags": article.tags,
        "status": article.status.value,
        "sort_order": article.sort_order,
        "view_count": article.view_count,
        "created_at": article.created_at.isoformat(),
        "updated_at": article.updated_at.isoformat(),
    })


@router.put("/articles/{article_id}")
async def update_article(
    article_id: uuid.UUID,
    req: ArticleUpdateRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Article).where(Article.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="文章不存在")

    try:
        article.type = ContentType(req.type)
    except ValueError:
        raise HTTPException(status_code=400, detail="无效的内容类型")

    try:
        article.status = ContentStatus(req.status)
    except ValueError:
        pass

    article.title = req.title
    article.summary = req.summary
    article.body = req.body
    article.cover_url = req.cover_url
    article.tags = req.tags
    article.sort_order = req.sort_order

    await db.commit()
    await db.refresh(article)

    return success({"id": str(article.id), "title": article.title, "status": article.status.value})


@router.delete("/articles/{article_id}")
async def delete_article(
    article_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Article).where(Article.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="文章不存在")

    await db.delete(article)
    await db.commit()
    return success({"deleted": True, "id": str(article_id)})


# ---- FAQs ----

@router.get("/faqs")
async def list_faqs(
    target_audience: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if target_audience:
        conditions.append(Faq.target_audience == target_audience)
    if category:
        conditions.append(Faq.category == category)
    if is_active is not None:
        conditions.append(Faq.is_active == is_active)

    base_where = and_(*conditions) if conditions else True

    count_result = await db.execute(
        select(func.count()).select_from(Faq).where(base_where)
    )
    total = count_result.scalar()

    result = await db.execute(
        select(Faq)
        .where(base_where)
        .order_by(Faq.sort_order.asc(), Faq.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    faqs = result.scalars().all()

    items = [
        {
            "id": str(f.id),
            "target_audience": f.target_audience,
            "category": f.category,
            "question": f.question,
            "answer": f.answer,
            "sort_order": f.sort_order,
            "is_active": f.is_active,
            "created_at": f.created_at.isoformat(),
        }
        for f in faqs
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


@router.post("/faqs")
async def create_faq(
    req: FaqCreateRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    faq = Faq(**req.model_dump())
    db.add(faq)
    await db.commit()
    await db.refresh(faq)
    return success({"id": str(faq.id), "question": faq.question})


@router.put("/faqs/{faq_id}")
async def update_faq(
    faq_id: uuid.UUID,
    req: FaqCreateRequest,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Faq).where(Faq.id == faq_id))
    faq = result.scalar_one_or_none()
    if not faq:
        raise HTTPException(status_code=404, detail="FAQ不存在")

    for field, value in req.model_dump().items():
        setattr(faq, field, value)

    await db.commit()
    await db.refresh(faq)
    return success({"id": str(faq.id), "question": faq.question})


@router.delete("/faqs/{faq_id}")
async def delete_faq(
    faq_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Faq).where(Faq.id == faq_id))
    faq = result.scalar_one_or_none()
    if not faq:
        raise HTTPException(status_code=404, detail="FAQ不存在")

    await db.delete(faq)
    await db.commit()
    return success({"deleted": True})


# ---- Recommend Strategies ----

@router.get("/recommend-strategies")
async def list_strategies(
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(RecommendStrategy).order_by(RecommendStrategy.created_at.desc())
    )
    strategies = result.scalars().all()
    items = [
        {
            "id": str(s.id),
            "name": s.name,
            "type": s.type,
            "condition": s.condition,
            "weight_delta": s.weight_delta,
            "is_active": s.is_active,
            "created_at": s.created_at.isoformat(),
        }
        for s in strategies
    ]
    return success(items)


@router.post("/recommend-strategies")
async def create_strategy(
    req: RecommendStrategyCreate,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    strategy = RecommendStrategy(
        name=req.name,
        type=req.type,
        condition=req.condition,
        weight_delta=req.weight_delta,
        is_active=req.is_active,
        created_by=admin.id,
    )
    db.add(strategy)
    await db.commit()
    await db.refresh(strategy)
    return success({"id": str(strategy.id), "name": strategy.name})


@router.patch("/recommend-strategies/{strategy_id}/toggle")
async def toggle_strategy(
    strategy_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(RecommendStrategy).where(RecommendStrategy.id == strategy_id))
    strategy = result.scalar_one_or_none()
    if not strategy:
        raise HTTPException(status_code=404, detail="策略不存在")

    strategy.is_active = not strategy.is_active
    await db.commit()
    return success({"id": str(strategy_id), "is_active": strategy.is_active})


@router.delete("/recommend-strategies/{strategy_id}")
async def delete_strategy(
    strategy_id: uuid.UUID,
    admin: AdminUser = Depends(get_current_p_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(RecommendStrategy).where(RecommendStrategy.id == strategy_id))
    strategy = result.scalar_one_or_none()
    if not strategy:
        raise HTTPException(status_code=404, detail="策略不存在")

    await db.delete(strategy)
    await db.commit()
    return success({"deleted": True})
