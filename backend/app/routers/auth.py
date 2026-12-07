from fastapi import Depends, APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select, or_
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError


from typing import Annotated

from app.schemas.auth import LoginRequest, LoginResponse
from app.schemas.users import UserRegister, UserResponse, AuctioneerProfileResponse
from app.database import get_db
from app.models.auctioneer_profile import AuctioneerProfile
from app.models.user import User
from app.security import hash_password, verify_password, create_access_token


router = APIRouter(prefix="/auth", tags=["Auth"])

dbSession = Annotated[Session, Depends(get_db)]

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def registerUser(user:UserRegister, db:dbSession):

    clean_username = user.username.strip()

    try:
        existing = db.scalar(select(User).where(
        or_(
            User.email == user.email,
            User.username == clean_username,
        )))

    except SQLAlchemyError as exc:
        raise HTTPException(detail="Failed to check user.", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR) from exc

    if existing:
        raise HTTPException(detail="Email or username already registered.", status_code=status.HTTP_409_CONFLICT)

    new_user = User(
        username = clean_username,
        email = user.email,
        password = hash_password(user.password),
        address = user.address,
        phone_number = user.phone_number,
        role = user.role,
        photo = user.photo,
    )

    db.add(new_user)
    db.flush()

    profile_response :AuctioneerProfileResponse | None = None
    if user.role == "auctioneer":
        profile = AuctioneerProfile(
            user_id = new_user.user_id,
            bank_name = user.bank_name.strip(),
            ifsc_code = user.ifsc_code.strip().upper(),
            account_holder_name = user.account_holder_name.strip(),
            phonepe_number = (user.phonepe_number.strip() if user.phonepe_number else None),
        )

        db.add(profile)
        db.flush()
        profile_response = AuctioneerProfileResponse.model_validate(profile)

    db.commit()
    db.refresh(new_user)

    return UserResponse(
        user_id=new_user.user_id,
        username=new_user.username,
        email=new_user.email,
        address=new_user.address,
        phone_number=new_user.phone_number,
        role=new_user.role,
        photo=new_user.photo,
        created_at=new_user.created_at,
        auctioneer_profile=profile_response,
)


@router.post("/login", response_model= LoginResponse)
def login(user: LoginRequest, db:dbSession):

    clean_email = user.email.strip().lower()

    try:
        existing_user = db.scalar(select(User).where(
            User.email == clean_email
        ))
    except SQLAlchemyError as exc:
        raise HTTPException(detail="Failed to check user identity.", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR) from exc

    if not existing_user or not verify_password(user.password, existing_user.password):
        raise HTTPException(detail="Invalid email or password..", status_code=status.HTTP_401_UNAUTHORIZED)

    token = create_access_token(user_id=existing_user.user_id, role=existing_user.role)

    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user_id=existing_user.user_id,
        role=existing_user.role,
    )

@router.post("/logout")
def logout():
    return {"message": "Logged out successfully."}