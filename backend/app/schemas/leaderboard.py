from decimal import Decimal

from pydantic import BaseModel


class TopBidderEntry(BaseModel):
    rank: int
    user_id: int
    username: str
    total_bids: int
    highest_bid_amount: Decimal
    total_bid_volume: Decimal


class LeaderboardResponse(BaseModel):
    top_bidders: list[TopBidderEntry]