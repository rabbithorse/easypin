@echo off
set DATABASE_URL=sqlite+aiosqlite:///./dev.db
set SECRET_KEY=dev-secret-key-change-in-prod
set ALLOWED_ORIGINS=["*"]
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
