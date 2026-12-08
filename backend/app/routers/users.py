from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.auctioneer_profile import AuctioneerProfile
from app.models.user import User
from app.schemas.users import (
    AuctioneerProfileResponse,
    PublicUserResponse,
    UserResponse,
)

router = APIRouter(prefix="/users", tags=["Users"])

dbSession = Annotated[Session, Depends(get_db)]
currentUser = Annotated[User, Depends(get_current_user)]


@router.get("/me", response_model=UserResponse)
def get_my_profile(current_user: currentUser, db: dbSession):
    profile_response: AuctioneerProfileResponse | None = None

    if current_user.role == "auctioneer":
        profile = db.scalar(
            select(AuctioneerProfile).where(
                AuctioneerProfile.user_id == current_user.user_id
            )
        )
        if profile:
            profile_response = AuctioneerProfileResponse.model_validate(profile)

    return UserResponse(
        user_id=current_user.user_id,
        username=current_user.username,
        email=current_user.email,
        address=current_user.address,
        phone_number=current_user.phone_number,
        role=current_user.role,
        photo=current_user.photo,
        created_at=current_user.created_at,
        auctioneer_profile=profile_response,
    )


@router.get("/{user_id}", response_model=PublicUserResponse)
def get_user_by_id(user_id: int, db: dbSession):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )
    return user