"""
End-to-end API test using SQLite in-memory database.
Tests: B端 register -> login -> company profile -> job CRUD -> workbench stats
       P端 admin login -> dashboard stats
"""
import asyncio
import sys
import os
import uuid as _uuid
sys.path.insert(0, os.path.dirname(__file__))

TEST_DB_URL = "sqlite+aiosqlite:///./test_e2e.db"

# Must set before pydantic-settings / app modules load
os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["SECRET_KEY"] = "test-secret-key-for-e2e-testing"
os.environ["ALLOWED_ORIGINS"] = '["http://localhost:3000"]'

# ── patch async engine before importing app ────────────────────────────────
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import text

test_engine = create_async_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestSessionLocal = async_sessionmaker(test_engine, expire_on_commit=False)

from app.database import Base
import app.models  # noqa: F401 – ensures all models are registered

async def override_get_db():
    async with TestSessionLocal() as session:
        yield session

async def init_db():
    # Remove stale DB file
    if os.path.exists("./test_e2e.db"):
        os.remove("./test_e2e.db")
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

async def drop_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    if os.path.exists("./test_e2e.db"):
        try:
            os.remove("./test_e2e.db")
        except Exception:
            pass

# ── FastAPI app + dependency override ─────────────────────────────────────
from app.main import app
from app.database import get_db
app.dependency_overrides[get_db] = override_get_db

from httpx import AsyncClient, ASGITransport

# ── test helpers ───────────────────────────────────────────────────────────
PASS = "\033[92mPASS\033[0m"
FAIL = "\033[91mFAIL\033[0m"
results = []

def check(label: str, condition: bool, detail: str = ""):
    icon = PASS if condition else FAIL
    msg = f"  {icon}  {label}"
    if detail and not condition:
        msg += f"\n       -> {detail[:200]}"
    print(msg)
    results.append(condition)

def unwrap(rj: dict) -> dict:
    """Unwrap {"success": true, "data": {...}} response wrapper."""
    return rj.get("data", rj) if isinstance(rj, dict) else rj

# ══════════════════════════════════════════════════════════════════════════
async def run_tests():
    await init_db()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:

        # ── 1. B端注册 & 登录 ─────────────────────────────────────────
        print("\n=== 1. B-side: Register & Login ===")
        r = await c.post("/api/b/auth/register", json={
            "phone": "13800138000",
            "password": "Test1234",
            "name": "Test User",
            "company_name": "Test Tech Co",
            "credit_code": "91110000MA00000000",
        })
        check("POST /api/b/auth/register: HTTP 200", r.status_code == 200, r.text)
        auth_data = unwrap(r.json())
        b_token = auth_data.get("access_token", "")
        check("register returns access_token", bool(b_token), r.text)

        r = await c.post("/api/b/auth/login", json={"phone": "13800138000", "password": "Test1234"})
        check("POST /api/b/auth/login: HTTP 200", r.status_code == 200, r.text)
        b_token = unwrap(r.json()).get("access_token", b_token)

        r = await c.post("/api/b/auth/login", json={"phone": "13800138000", "password": "wrong"})
        check("POST /api/b/auth/login wrong password: HTTP 401", r.status_code == 401, r.text)

        B = {"Authorization": f"Bearer {b_token}"}

        # ── 2. 企业信息 ───────────────────────────────────────────────
        print("\n=== 2. B-side: Company Profile ===")
        r = await c.get("/api/b/company", headers=B)
        check("GET /api/b/company: HTTP 200", r.status_code == 200, r.text)
        co_data = unwrap(r.json()) if r.status_code == 200 else {}
        check("company.name correct", co_data.get("name") == "Test Tech Co", str(co_data))
        company_id = co_data.get("id")

        r = await c.put("/api/b/company", headers=B, json={
            "name": "Test Tech Co (Updated)",
            "description": "Focused on disability employment",
        })
        check("PUT /api/b/company: HTTP 200", r.status_code == 200, r.text)

        # ── Approve company directly in DB so jobs can be created ──────
        if company_id:
            from app.models.company import Company
            from app.models.enums import CompanyStatus
            from sqlalchemy import update
            async with TestSessionLocal() as session:
                await session.execute(
                    update(Company)
                    .where(Company.id == _uuid.UUID(company_id))
                    .values(status=CompanyStatus.ACTIVE)
                )
                await session.commit()

        # ── 3. 岗位 CRUD ──────────────────────────────────────────────
        print("\n=== 3. B-side: Job Management ===")
        r = await c.post("/api/b/jobs", headers=B, json={
            "title": "Customer Service",
            "city": "Beijing",
            "district": "Chaoyang",
            "salary_min": 4000,
            "salary_max": 6000,
            "description": "Handle customer inquiries",
            "requirements": "Good communication skills",
            "education_required": "HIGH_SCHOOL",
            "experience_required": "ONE_TO_THREE",
            "disability_level_any": True,
            "disability_types": [],
            "disability_levels": [],
            "skill_tags": ["Communication", "Patience"],
            "welfare_tags": ["Social Insurance"],
            "accessibility_support": [],
            "workplace_type": "ONSITE",
            "job_type": "FULL_TIME",
            "headcount": 3,
        })
        check("POST /api/b/jobs: HTTP 200/201", r.status_code in (200, 201), r.text)
        job_id = None
        if r.status_code in (200, 201):
            job_data = unwrap(r.json())
            job_id = job_data.get("id")
            check("job.id present", bool(job_id), r.text)

        r = await c.get("/api/b/jobs", headers=B)
        check("GET /api/b/jobs: HTTP 200", r.status_code == 200, r.text)
        if r.status_code == 200:
            data = unwrap(r.json())
            items = data.get("items") or data.get("list") or (data if isinstance(data, list) else [])
            check("jobs list non-empty", len(items) > 0, str(data)[:200])

        if job_id:
            r = await c.get(f"/api/b/jobs/{job_id}", headers=B)
            check("GET /api/b/jobs/{id}: HTTP 200", r.status_code == 200, r.text)

        # ── 4. 工作台统计 ─────────────────────────────────────────────
        print("\n=== 4. B-side: Workbench Stats ===")
        r = await c.get("/api/b/workbench/stats", headers=B)
        check("GET /api/b/workbench/stats: HTTP 200", r.status_code == 200, r.text)
        if r.status_code == 200:
            ws = unwrap(r.json())
            check("workbench has 'jobs' field", "jobs" in ws, str(ws))
            check("workbench has 'applications' field", "applications" in ws, str(ws))

        # ── 5. 认证保护 ───────────────────────────────────────────────
        print("\n=== 5. Auth Protection ===")
        r = await c.get("/api/b/company")
        check("no token -> HTTP 403", r.status_code == 403, r.text)
        r = await c.get("/api/b/company", headers={"Authorization": "Bearer invalid.token.here"})
        check("invalid token -> HTTP 401", r.status_code == 401, r.text)

        # ── 6. P端管理员 ──────────────────────────────────────────────
        print("\n=== 6. P-side: Admin Setup & Login ===")
        # Create a superadmin directly in DB
        from app.models.admin import AdminUser
        from passlib.context import CryptContext
        pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
        admin_id = _uuid.uuid4()
        async with TestSessionLocal() as session:
            admin = AdminUser(
                id=admin_id,
                username="admin",
                password_hash=pwd_ctx.hash("admin123"),
                name="Super Admin",
                is_super=True,
            )
            session.add(admin)
            await session.commit()

        r = await c.post("/api/p/auth/login", json={"username": "admin", "password": "admin123"})
        check("POST /api/p/auth/login: HTTP 200", r.status_code == 200, r.text)
        if r.status_code == 200:
            p_token = unwrap(r.json()).get("access_token", "")
            check("P-side login returns access_token", bool(p_token), r.text)
            P = {"Authorization": f"Bearer {p_token}"}

            r = await c.get("/api/p/dashboard/stats", headers=P)
            check("GET /api/p/dashboard/stats: HTTP 200", r.status_code == 200, r.text)

            r = await c.get("/api/p/system/roles", headers=P)
            check("GET /api/p/system/roles: HTTP 200", r.status_code == 200, r.text)

    await drop_db()

    # ── Summary ─────────────────────────────────────────────────────────
    passed = sum(results)
    total = len(results)
    print(f"\n{'='*50}")
    print(f"Results: {passed}/{total} passed")
    if passed == total:
        print("\033[92m[OK] All tests passed\033[0m")
    else:
        print(f"\033[91m[FAIL] {total - passed} test(s) failed\033[0m")
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(run_tests())
