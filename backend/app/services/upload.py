import os
import uuid
import logging
from fastapi import UploadFile, HTTPException
from app.config import settings

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
ALLOWED_DOC_TYPES = {"application/pdf", "image/jpeg", "image/png"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB
MAX_DOC_SIZE = 20 * 1024 * 1024  # 20 MB


async def save_upload(file: UploadFile, category: str, allowed_types: set, max_size: int) -> str:
    """Save uploaded file to local disk and return the URL path."""
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"不支持的文件类型: {file.content_type}，允许: {', '.join(allowed_types)}",
        )

    contents = await file.read()
    if len(contents) > max_size:
        raise HTTPException(
            status_code=400,
            detail=f"文件过大，最大允许 {max_size // (1024 * 1024)} MB",
        )

    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else "bin"
    filename = f"{uuid.uuid4()}.{ext}"
    dir_path = os.path.join(settings.UPLOAD_DIR, category)
    file_path = os.path.join(dir_path, filename)

    print(f"[upload] UPLOAD_DIR={settings.UPLOAD_DIR!r} dir={dir_path!r} path={file_path!r} size={len(contents)}", flush=True)

    os.makedirs(dir_path, exist_ok=True)

    with open(file_path, "wb") as f:
        f.write(contents)

    print(f"[upload] saved OK: {file_path!r}", flush=True)
    return f"{settings.UPLOADS_URL_PREFIX}/{category}/{filename}"


async def save_image(file: UploadFile, category: str) -> str:
    return await save_upload(file, category, ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE)


async def save_document(file: UploadFile, category: str) -> str:
    return await save_upload(file, category, ALLOWED_DOC_TYPES, MAX_DOC_SIZE)
