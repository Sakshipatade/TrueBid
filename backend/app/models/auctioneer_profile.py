from datetime import datetime 
from sqlalchemy import ForeignKey, func, String, Identity, DateTime
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base

class AuctioneerProfile(Base):
    __tablename__ = "auctioneer_profiles"

    profile_id:Mapped[int] = mapped_column(Identity(always=True), primary_key=True)
    user_id:Mapped[int] = mapped_column(ForeignKey("users.user_id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    bank_name:Mapped[str] = mapped_column(String(100), nullable=False)
    ifsc_code:Mapped[str] = mapped_column(String(20), nullable=False)
    account_holder_name:Mapped[str] = mapped_column(String(120), nullable=False)
    phonepe_number:Mapped[str | None] = mapped_column(String(120), nullable=True)
    created_at:Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    