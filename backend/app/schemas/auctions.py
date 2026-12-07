from datetime import datetime
from typing import Literal
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, model_validator

class AuctionCreate(BaseModel):
    user_id:int
    title:str = Field(..., min_length=2, max_length=120)
    description:str | None = None
    item_condition:Literal["new", "used"] = "new"
    starting_price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    auction_start_time:datetime
    auction_end_time:datetime
    item_image:str | None = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def validate_auction_window(self) -> "AuctionCreate":
        if not self.title.strip():
            raise ValueError("Title cannot be empty or whitespace.")
        
        if self.auction_end_time <= self.auction_start_time:
            raise ValueError("Auction end time must be greater than auction start time...")
        return self


class AuctionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    auction_id: int
    user_id: int
    title: str
    description: str | None = None
    item_condition: str
    starting_price: Decimal
    current_price: Decimal
    status: str
    auction_start_time: datetime
    auction_end_time: datetime
    item_image: str | None = None
    created_at: datetime


