"""add profile and notification settings to job_preferences

Revision ID: add_pref_settings
Revises:
Create Date: 2026-07-29

Adds resume_visible, disability_share_level and notify_* columns to the
job_preferences table so the miniprogram settings page can persist privacy
and notification preferences without wiping unrelated preference fields.
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "add_pref_settings"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "job_preferences",
        sa.Column("resume_visible", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )
    op.add_column(
        "job_preferences",
        sa.Column("disability_share_level", sa.String(length=20), nullable=False, server_default="HR_ONLY"),
    )
    op.add_column(
        "job_preferences",
        sa.Column("notify_interview", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )
    op.add_column(
        "job_preferences",
        sa.Column("notify_application", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )
    op.add_column(
        "job_preferences",
        sa.Column("notify_job_match", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )


def downgrade() -> None:
    op.drop_column("job_preferences", "notify_job_match")
    op.drop_column("job_preferences", "notify_application")
    op.drop_column("job_preferences", "notify_interview")
    op.drop_column("job_preferences", "disability_share_level")
    op.drop_column("job_preferences", "resume_visible")
