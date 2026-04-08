import uuid
from datetime import datetime
from sqlalchemy import String, Integer, Boolean, Text, JSON, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid
from app.database import Base
from app.models.enums import JobStatus


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    company_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("companies.id"))
    title: Mapped[str] = mapped_column(String(200))
    salary_min: Mapped[int | None] = mapped_column(Integer)
    salary_max: Mapped[int | None] = mapped_column(Integer)
    salary_negotiable: Mapped[bool] = mapped_column(Boolean, default=False)
    city: Mapped[str | None] = mapped_column(String(50))
    remote_ok: Mapped[bool] = mapped_column(Boolean, default=False)
    description: Mapped[str | None] = mapped_column(Text)
    accessibility_support: Mapped[list | None] = mapped_column(JSON)
    disability_types: Mapped[list | None] = mapped_column(JSON)
    disability_levels: Mapped[list | None] = mapped_column(JSON)
    education_required: Mapped[str | None] = mapped_column(String(50))
    experience_required: Mapped[str | None] = mapped_column(String(50))
    skill_tags: Mapped[list | None] = mapped_column(JSON)
    status: Mapped[JobStatus] = mapped_column(default=JobStatus.PENDING)
    audit_note: Mapped[str | None] = mapped_column(Text)
    is_suspicious: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    company: Mapped["Company"] = relationship("Company", back_populates="jobs")
    applications: Mapped[list["Application"]] = relationship("Application", back_populates="job")
    conversations: Mapped[list["Conversation"]] = relationship("Conversation", back_populates="job")
