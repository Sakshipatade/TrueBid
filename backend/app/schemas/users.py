from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class AuctioneerProfileCreate(BaseModel):
    bank_name: str = Field(..., min_length=2, max_length=100)
    ifsc_code: str = Field(..., min_length=11, max_length=11)
    account_holder_name: str = Field(..., min_length=2, max_length=120)
    phonepe_number: str | None = Field(default=None, max_length=20)


class AuctioneerProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    profile_id: int
    user_id: int
    bank_name: str
    ifsc_code: str
    account_holder_name: str
    phonepe_number: str | None = None
    created_at: datetime


class UserRegister(BaseModel):
    username: str = Field(..., min_length=2, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    address: str | None = None
    phone_number: str | None = Field(default=None, max_length=15)
    role: Literal["bidder", "auctioneer"] = "bidder"
    photo: str | None = Field(default=None, max_length=255)

    # Required when role == "auctioneer"
    bank_name: str | None = Field(default=None, max_length=100)
    ifsc_code: str | None = Field(default=None, max_length=11)
    account_holder_name: str | None = Field(default=None, max_length=120)
    phonepe_number: str | None = Field(default=None, max_length=20)

    @model_validator(mode="after")
    def require_payout_field_for_auctioneer(self) -> "UserRegister":
        if self.role == "auctioneer":
            missing = [
                name
                for name in ("bank_name", "ifsc_code", "account_holder_name")
                if not getattr(self, name) or not getattr(self, name).strip()
            ]
            if missing:
                raise ValueError(
                    f"Missing required auctioneer fields: {', '.join(missing)}"
                )
        return self


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    username: str
    email: EmailStr
    address: str | None = None
    phone_number: str | None = None
    role: str
    photo: str | None = None
    created_at: datetime
    auctioneer_profile: AuctioneerProfileResponse | None = None


class PublicUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    username: str
    role: str
    photo: str | None = None
    created_at: datetime