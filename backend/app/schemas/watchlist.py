from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class WatchlistToggleResponse(BaseModel):
    auction_id: int
    watched: bool
    message: str


class WatchlistAuctionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    watchlist_id: int
    auction_id: int
    title: str
    item_condition: str
    starting_price: Decimal
    current_price: Decimal
    status: str
    auction_end_time: datetime
    item_image: str | None = None
    added_at: datetime