from datetime import datetime
from decimal import Decimal
from sqlalchemy import func, DateTime, ForeignKey, String, Text,Identity, Numeric
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Auction(Base):
    __tablename__ = "auctions"

    auction_id:Mapped[int] = mapped_column(Identity(always=True), primary_key=True)
    user_id:Mapped[int] = mapped_column(ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    title:Mapped[str] = mapped_column(String(120), nullable=False)
    description:Mapped[str | None] = mapped_column(Text, nullable=True)
    item_condition:Mapped[str] = mapped_column(String(20), default="new", server_default="new", nullable=False)
    starting_price:Mapped[Decimal] = mapped_column(Numeric(12,2), nullable=False)
    current_price:Mapped[Decimal] = mapped_column(Numeric(12,2), nullable=False)
    status:Mapped[str] = mapped_column(String(20), default="active", server_default="active", nullable=False)
    auction_start_time:Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    auction_end_time:Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    item_image:Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at:Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)