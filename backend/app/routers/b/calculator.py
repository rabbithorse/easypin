from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.dependencies import get_current_b_user
from app.models.company import CompanyUser
from app.models.ops import FundParam
from app.schemas.common import success
import math

router = APIRouter(tags=["B端-残保金计算器"])


class CalculatorRequest(BaseModel):
    city: str
    total_employees: int
    actual_disabled_count: int


@router.post("/calculate")
async def calculate_fund(
    req: CalculatorRequest,
    b_user: CompanyUser = Depends(get_current_b_user),
    db: AsyncSession = Depends(get_db),
):
    """
    残保金公式:
    - 应安置残疾人数 = 在职职工总数 × 1.5%（向上取整，至少1人）
    - 差额人数 = max(0, 应安置人数 - 实际安置人数)
    - 年缴纳额 = 上年度当地职工年均工资 × 差额人数 × 征收比例 × 减征系数
    """
    # Load fund params for city
    result = await db.execute(
        select(FundParam).where(FundParam.city == req.city)
    )
    param = result.scalar_one_or_none()

    if not param:
        raise HTTPException(
            status_code=404,
            detail=f"未找到城市 [{req.city}] 的残保金参数，请联系平台配置"
        )

    required_count = max(1, math.ceil(req.total_employees * 0.015))
    shortage = max(0, required_count - req.actual_disabled_count)

    annual_fund = param.avg_wage * shortage * param.levy_rate * param.reduction_coefficient
    monthly_fund = annual_fund / 12

    return success({
        "city": req.city,
        "province": param.province,
        "total_employees": req.total_employees,
        "actual_disabled_count": req.actual_disabled_count,
        "required_disabled_count": required_count,
        "shortage_count": shortage,
        "avg_wage": param.avg_wage,
        "levy_rate": param.levy_rate,
        "reduction_coefficient": param.reduction_coefficient,
        "annual_fund_amount": round(annual_fund, 2),
        "monthly_fund_amount": round(monthly_fund, 2),
        "policy_doc_url": param.policy_doc_url,
        "note": "已达标，无需缴纳残保金" if shortage == 0 else f"还需安置 {shortage} 名残疾人员工",
    })


@router.get("/params")
async def list_fund_params(
    province: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    b_user: CompanyUser = Depends(get_current_b_user),
):
    """List available fund params (cities with configured rates)."""
    query = select(FundParam)
    if province:
        query = query.where(FundParam.province == province)
    query = query.order_by(FundParam.province, FundParam.city)

    result = await db.execute(query)
    params = result.scalars().all()

    items = [
        {
            "id": str(p.id),
            "province": p.province,
            "city": p.city,
            "avg_wage": p.avg_wage,
            "levy_rate": p.levy_rate,
            "reduction_coefficient": p.reduction_coefficient,
            "policy_doc_url": p.policy_doc_url,
            "updated_at": p.updated_at.isoformat(),
        }
        for p in params
    ]
    return success(items)
