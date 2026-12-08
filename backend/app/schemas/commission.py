from decimal import Decimal

from pydantic import BaseModel, Field


class CommissionSubmitRequest(BaseModel):
    auction_id: int
    commission_rate: Decimal = Field(
        default=Decimal("5.00"),
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )


class CommissionSubmitResponse(BaseModel):
    auction_id: int
    title: str
    winning_bid_amount: Decimal
    commission_rate: Decimal
    commission_amount: Decimal
    net_payout_amount: Decimal
    status: str