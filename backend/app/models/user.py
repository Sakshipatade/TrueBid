from datetime import datetime, timezone
from sqlalchemy import DateTime, String, Text, ForeignKey, func, Identity, true
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class User(Base):
    __tablename__ = "users"

    user_id:Mapped[int] = mapped_column(Identity(always=True), primary_key=True)
    username:Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    password:Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    phone_number: Mapped[str | None] = mapped_column(String(20), nullable=True)
    role: Mapped[str] = mapped_column(String(20), default="bidder", server_default="bidder", nullable=False)
    photo: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True),server_default=func.now(),nullable=False,)




