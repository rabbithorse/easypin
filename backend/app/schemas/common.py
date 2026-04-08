from pydantic import BaseModel
from typing import Generic, TypeVar, Any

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


def success(data: Any = None) -> dict:
    return {"success": True, "data": data}


def error(message: str, code: int = 400) -> dict:
    return {"success": False, "message": message, "code": code}
