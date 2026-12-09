from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class BidCreate(BaseModel):
    auction_id: int
    bid_amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)


class BidResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    bid_id: int
    auction_id: int
    user_id: int
    username: str | None = None
    profile_image: str | None = None
    bid_amount: Decimal
    created_at: datetime


class AuctionBidItem(BaseModel):
    bid_id: int
    auction_id: int
    user_id: int
    username: str
    bid_amount: Decimal
    created_at: datetime


class WonAuctionResponse(BaseModel):
    auction_id: int
    title: str
    item_condition: str
    item_image: str | None = None
    winning_bid_amount: Decimal
    status: str
    auction_end_time: datetime