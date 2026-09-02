import uuid
from datetime import datetime
from sqlalchemy import String, Integer, Boolean, Text, JSON, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid
from app.database import Base
from app.models.enums import UserStatus


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    phone: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    name: Mapped[str | None] = mapped_column(String(50))
    gender: Mapped[str | None] = mapped_column(String(10))
    age: Mapped[int | None] = mapped_column(Integer)
    education: Mapped[str | None] = mapped_column(String(50))
    school: Mapped[str | None] = mapped_column(String(100))
    disability_types: Mapped[list | None] = mapped_column(JSON)
    disability_levels: Mapped[list | None] = mapped_column(JSON)
    id_card_no: Mapped[str | None] = mapped_column(String(20))
    disability_cert_url: Mapped[str | None] = mapped_column(String(500))
    disability_cert_no: Mapped[str | None] = mapped_column(String(100))
    cert_authority: Mapped[str | None] = mapped_column(String(200))
    cert_expiry: Mapped[datetime | None] = mapped_column(DateTime)
    avatar_url: Mapped[str | None] = mapped_column(String(500))
    status: Mapped[UserStatus] = mapped_column(default=UserStatus.PENDING)
    employment_status: Mapped[str | None] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    resume: Mapped["UserResume | None"] = relationship("UserResume", back_populates="user", uselist=False)
    preference: Mapped["JobPreference | None"] = relationship("JobPreference", back_populates="user", uselist=False)
    applications: Mapped[list["Application"]] = relationship("Application", back_populates="user")
    favorites: Mapped[list["JobFavorite"]] = relationship("JobFavorite", back_populates="user")
    conversations: Mapped[list["Conversation"]] = relationship("Conversation", back_populates="user")


class UserResume(Base):
    __tablename__ = "user_resumes"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("users.id"), unique=True)
    skills: Mapped[list | None] = mapped_column(JSON)
    certificates: Mapped[list | None] = mapped_column(JSON)
    self_description: Mapped[str | None] = mapped_column(Text)
    resume_file_url: Mapped[str | None] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user: Mapped["User"] = relationship("User", back_populates="resume")
    work_experiences: Mapped[list["WorkExperience"]] = relationship(
        "WorkExperience", back_populates="resume", cascade="all, delete-orphan"
    )


class WorkExperience(Base):
    __tablename__ = "work_experiences"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    resume_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("user_resumes.id"))
    company_name: Mapped[str] = mapped_column(String(100))
    position: Mapped[str] = mapped_column(String(100))
    start_date: Mapped[datetime] = mapped_column(DateTime)
    end_date: Mapped[datetime | None] = mapped_column(DateTime)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False)
    description: Mapped[str | None] = mapped_column(Text)
    domain: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    resume: Mapped["UserResume"] = relationship("UserResume", back_populates="work_experiences")


class JobPreference(Base):
    __tablename__ = "job_preferences"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("users.id"), unique=True)
    industries: Mapped[list | None] = mapped_column(JSON)
    salary_min: Mapped[int | None] = mapped_column(Integer)
    salary_max: Mapped[int | None] = mapped_column(Integer)
    work_type: Mapped[str | None] = mapped_column(String(20))
    city: Mapped[str | None] = mapped_column(String(50))
    remote_ok: Mapped[bool] = mapped_column(Boolean, default=False)
    accessibility_needs: Mapped[list | None] = mapped_column(JSON)
    education_requirement: Mapped[str | None] = mapped_column(String(50))
    company_size: Mapped[str | None] = mapped_column(String(50))
    # Profile / notification settings (stored alongside job preference)
    resume_visible: Mapped[bool] = mapped_column(Boolean, default=True)
    disability_share_level: Mapped[str] = mapped_column(String(20), default="HR_ONLY")
    notify_interview: Mapped[bool] = mapped_column(Boolean, default=True)
    notify_application: Mapped[bool] = mapped_column(Boolean, default=True)
    notify_job_match: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user: Mapped["User"] = relationship("User", back_populates="preference")


class JobFavorite(Base):
    __tablename__ = "job_favorites"
    __table_args__ = (UniqueConstraint("user_id", "job_id"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("users.id"))
    job_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("jobs.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    user: Mapped["User"] = relationship("User", back_populates="favorites")
    job: Mapped["Job"] = relationship("Job")
