"""
Dev quick-start: create SQLite tables + seed an admin account.
Run once before starting the server with SQLite.
"""
import asyncio
import os
import uuid

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./dev.db")
os.environ.setdefault("SECRET_KEY", "dev-secret-key-change-in-prod")
os.environ.setdefault("ALLOWED_ORIGINS", '["http://localhost:5173","http://localhost:5175"]')

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from app.database import Base
import app.models  # register all models

engine = create_async_engine(os.environ["DATABASE_URL"], connect_args={"check_same_thread": False})
Session = async_sessionmaker(engine, expire_on_commit=False)

async def main():
    # Create all tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("[OK] Tables created")

    # Seed superadmin
    from app.models.admin import AdminUser
    from passlib.context import CryptContext
    from sqlalchemy import select

    pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    async with Session() as db:
        existing = await db.execute(select(AdminUser).where(AdminUser.username == "admin"))
        if existing.scalar_one_or_none():
            print("[OK] Admin already exists — skipping seed")
        else:
            db.add(AdminUser(
                id=uuid.uuid4(),
                username="admin",
                password_hash=pwd_ctx.hash("admin123"),
                name="Super Admin",
                is_super=True,
            ))
            await db.commit()
            print("[OK] Admin created  username=admin  password=admin123")

    # Seed test company (ACTIVE status for dev testing)
    from app.models.company import Company, CompanyUser
    from app.models.enums import CompanyStatus

    async with Session() as db:
        existing = await db.execute(select(CompanyUser).where(CompanyUser.phone == "13800000001"))
        if existing.scalar_one_or_none():
            print("[OK] Test company already exists — skipping seed")
        else:
            company = Company(
                id=uuid.uuid4(),
                name="测试科技有限公司",
                credit_code="TEST00000000000001",
                status=CompanyStatus.ACTIVE,
                trust_score=80.0,
            )
            db.add(company)
            await db.flush()
            db.add(CompanyUser(
                id=uuid.uuid4(),
                company_id=company.id,
                phone="13800000001",
                password_hash=pwd_ctx.hash("test123"),
                name="测试用户",
                role="OWNER",
            ))
            await db.commit()
            print("[OK] Test company created  phone=13800000001  password=test123")

    print("\nNow start the backend:")
    print('  set DATABASE_URL=sqlite+aiosqlite:///./dev.db')
    print('  set SECRET_KEY=dev-secret-key-change-in-prod')
    print('  set ALLOWED_ORIGINS=["http://localhost:5173","http://localhost:5175"]')
    print("  uvicorn app.main:app --reload --port 8000")

if __name__ == "__main__":
    asyncio.run(main())
