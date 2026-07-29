from pydantic import BaseModel
from typing import Generic, TypeVar, Any
import re

T = TypeVar("T")


class Pagination(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int


class PagedResponse(BaseModel, Generic[T]):
    items: list[T]
    pagination: Pagination


class ApiResponse(BaseModel, Generic[T]):
    success: bool = True
    data: T | None = None
    message: str | None = None
    code: int | None = None


# Matches naive-UTC ISO timestamps like "2026-07-29T04:00:00" / "...04:00:00.123456"
# but NOT tz-aware ones that already carry an offset ("...Z" / "...+08:00").
_NAIVE_ISO = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$")


def _normalize_utc(obj: Any) -> Any:
    """Append 'Z' to naive-UTC ISO timestamps so clients render them in local time.

    The backend stores all timestamps via ``datetime.utcnow()`` (naive UTC) and
    serializes them with ``.isoformat()``, which drops any timezone suffix. JS
    ``new Date(iso)`` then parses the string as *local* time, so a 12:00 Beijing
    instant (04:00 UTC) renders as "04:00". Adding 'Z' marks it as UTC so clients
    convert to their local (Beijing) timezone on display.
    """
    if isinstance(obj, str):
        return obj + "Z" if _NAIVE_ISO.match(obj) else obj
    if isinstance(obj, dict):
        return {k: _normalize_utc(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_normalize_utc(v) for v in obj]
    return obj


def success(data: Any = None) -> dict:
    return {"success": True, "data": _normalize_utc(data)}


def error(message: str, code: int = 400) -> dict:
    return {"success": False, "message": message, "code": code}
