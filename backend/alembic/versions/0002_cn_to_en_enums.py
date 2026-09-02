"""convert disability_types and education to english enums

Revision ID: cn_to_en_enums
Revises: add_pref_settings
Create Date: 2026-07-29

Earlier the miniprogram stored disability_types and education as Chinese
strings while the B-side and jobs used English enums, so recommend/filter
matching silently failed. Standardize existing rows to the English enum
values. New rows are already written in English by the updated clients.
"""
import json
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "cn_to_en_enums"
down_revision = "add_pref_settings"
branch_labels = None
depends_on = None


DISABILITY_MAP = {
    "肢体": "LIMB",
    "视力": "VISUAL",
    "听力": "HEARING",
    "言语": "SPEECH",
    "智力": "INTELLECTUAL",
    "精神": "MENTAL",
    "多重": "MULTIPLE",
}

EDUCATION_MAP = {
    "不限": "ANY",
    "初中": "JUNIOR_HIGH",
    "初中及以下": "JUNIOR_HIGH",
    "高中": "HIGH_SCHOOL",
    "高中/中专": "HIGH_SCHOOL",
    "大专": "COLLEGE",
    "本科": "BACHELOR",
    "研究生": "MASTER",
    "研究生及以上": "MASTER",
    "硕士": "MASTER",
    "博士及以上": "MASTER",
}


def _convert_list(raw):
    if raw is None:
        return None
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except (ValueError, TypeError):
            return raw
    if not isinstance(raw, list):
        return raw
    return [DISABILITY_MAP.get(x, x) if isinstance(x, str) else x for x in raw]


def _upgrade_table(table_name, has_education_col, education_col_name):
    bind = op.get_bind()
    cols = [sa.column("id"), sa.column("disability_types", sa.JSON())]
    if has_education_col:
        cols.append(sa.column(education_col_name, sa.String()))
    t = sa.table(table_name, *cols)

    rows = bind.execute(sa.select(t.c.id, t.c.disability_types, *([t.c[education_col_name]] if has_education_col else []))).fetchall()

    for row in rows:
        new_d = _convert_list(row.disability_types)
        values = {"disability_types": new_d}
        if has_education_col:
            cur_edu = getattr(row, education_col_name)
            values[education_col_name] = EDUCATION_MAP.get(cur_edu, cur_edu) if isinstance(cur_edu, str) else cur_edu
        bind.execute(sa.update(t).where(t.c.id == row.id).values(**values))


def upgrade() -> None:
    _upgrade_table("users", True, "education")
    _upgrade_table("jobs", True, "education_required")


def downgrade() -> None:
    # Non-reversible data conversion; no-op on downgrade.
    pass
