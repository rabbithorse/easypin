from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os
from app.config import settings
from app.database import engine, Base
import app.models  # noqa: F401 — register all models with Base.metadata

# C端 routers
from app.routers.c import auth as c_auth
from app.routers.c import profile as c_profile
from app.routers.c import jobs as c_jobs
from app.routers.c import applications as c_apps
from app.routers.c import conversations as c_conv
from app.routers.c import interviews as c_interviews
from app.routers.c import favorites as c_favorites

# B端 routers
from app.routers.b import auth as b_auth
from app.routers.b import company as b_company
from app.routers.b import jobs as b_jobs
from app.routers.b import applications as b_apps
from app.routers.b import conversations as b_conv
from app.routers.b import calculator as b_calc
from app.routers.b import workbench as b_workbench

# P端 routers
from app.routers.p import auth as p_auth
from app.routers.p import dashboard as p_dashboard
from app.routers.p import users as p_users
from app.routers.p import companies as p_companies
from app.routers.p import jobs as p_jobs
from app.routers.p import content as p_content
from app.routers.p import ops as p_ops
from app.routers.p import system as p_system
from app.routers.p import tickets as p_tickets


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="EasyPin API",
        description="残疾人求职平台 API — 三端 (C/B/P)",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # C端 routes
    app.include_router(c_auth.router, prefix="/api/c/auth")
    app.include_router(c_profile.router, prefix="/api/c/profile")
    app.include_router(c_jobs.router, prefix="/api/c/jobs")
    app.include_router(c_apps.router, prefix="/api/c/applications")
    app.include_router(c_conv.router, prefix="/api/c/conversations")
    app.include_router(c_interviews.router, prefix="/api/c/interviews")
    app.include_router(c_favorites.router, prefix="/api/c/favorites")

    # B端 routes
    app.include_router(b_auth.router, prefix="/api/b/auth")
    app.include_router(b_company.router, prefix="/api/b/company")
    app.include_router(b_jobs.router, prefix="/api/b/jobs")
    app.include_router(b_apps.router, prefix="/api/b/applications")
    app.include_router(b_conv.router, prefix="/api/b/conversations")
    app.include_router(b_calc.router, prefix="/api/b/calculator")
    app.include_router(b_workbench.router, prefix="/api/b/workbench")

    # P端 routes
    app.include_router(p_auth.router, prefix="/api/p/auth")
    app.include_router(p_dashboard.router, prefix="/api/p/dashboard")
    app.include_router(p_users.router, prefix="/api/p/users")
    app.include_router(p_companies.router, prefix="/api/p/companies")
    app.include_router(p_jobs.router, prefix="/api/p/jobs")
    app.include_router(p_content.router, prefix="/api/p/content")
    app.include_router(p_ops.router, prefix="/api/p/ops")
    app.include_router(p_system.router, prefix="/api/p/system")
    app.include_router(p_tickets.router, prefix="/api/p/tickets")

    # Static file serving for uploads
    if os.path.exists(settings.UPLOAD_DIR):
        app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

    @app.get("/api/health")
    async def health():
        return {"status": "ok", "service": "EasyPin API", "version": "1.0.0"}

    return app


app = create_app()
