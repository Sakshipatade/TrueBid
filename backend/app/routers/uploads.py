from pathlib import Path
from uuid import uuid4
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from app.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/uploads", tags=["uploads"])

UPLOAD_DIR = Path("uploads/auctions")
COMMISSION_UPLOAD_DIR = Path("uploads/commissions")

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
COMMISSION_ALLOWED_TYPES = {
    **ALLOWED_TYPES,
    "application/pdf": ".pdf",
}

MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
COMMISSION_MAX_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/auction-image", status_code=status.HTTP_201_CREATED)
async def upload_auction_image(file: UploadFile = File(...)):
    ext = ALLOWED_TYPES.get((file.content_type or "").lower())
    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, and WEBP images are allowed.",
        )

    if file.size is not None and file.size > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds the 10 MB limit.",
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(data) > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds the 10 MB limit.",
        )

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{ext}"
    filepath = UPLOAD_DIR / filename
    filepath.write_bytes(data)

    return {
        "filename": filename,
        "url": f"/uploads/auctions/{filename}",
    }


@router.post("/commission-proof", status_code=status.HTTP_201_CREATED)
async def upload_commission_proof(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    ext = COMMISSION_ALLOWED_TYPES.get((file.content_type or "").lower())
    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, WEBP images, or PDF files are allowed.",
        )

    if file.size is not None and file.size > COMMISSION_MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Commission proof exceeds the 5 MB limit.",
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(data) > COMMISSION_MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Commission proof exceeds the 5 MB limit.",
        )

    COMMISSION_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{ext}"
    filepath = COMMISSION_UPLOAD_DIR / filename
    filepath.write_bytes(data)

    return {
        "filename": filename,
        "url": f"/uploads/commissions/{filename}",
        "uploaded_by": current_user.user_id,
    }


@router.get("/commissions/{filename}")
def get_commission_proof(
    filename: str,
    current_user: User = Depends(get_current_user),
):
    safe_name = Path(filename).name
    filepath = COMMISSION_UPLOAD_DIR / safe_name

    if not filepath.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Commission proof not found.",
        )

    return FileResponse(path=filepath, filename=safe_name)