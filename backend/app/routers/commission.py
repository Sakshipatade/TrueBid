from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_auctioneer
from app.models.auction import Auction
from app.models.bid import Bid
from app.models.user import User
from app.schemas.commission import CommissionSubmitRequest, CommissionSubmitResponse

router = APIRouter(tags=["Commission"])

dbSession = Annotated[Session, Depends(get_db)]
auctioneerUser = Annotated[User, Depends(require_auctioneer)]


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.post("/submit-commission", response_model=CommissionSubmitResponse)
def submit_commission(
    payload: CommissionSubmitRequest,
    current_user: auctioneerUser,
    db: dbSession,
):
    auction = db.get(Auction, payload.auction_id)
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )

    if auction.user_id != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only submit commission for your own auctions.",
        )

    now = datetime.now(timezone.utc)
    end_dt = _as_utc(auction.auction_end_time)
    effective_status = (
        "ended" if auction.status == "active" and now >= end_dt else auction.status
    )
    if effective_status not in {"closed", "ended", "completed"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Commission can only be submitted after the auction is closed or ended.",
        )

    top_bid = db.scalar(
        select(Bid)
        .where(Bid.auction_id == auction.auction_id)
        .order_by(Bid.bid_amount.desc(), Bid.created_at.asc())
        .limit(1)
    )
    if not top_bid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot calculate commission on an auction with no bids.",
        )

    winning_amount = top_bid.bid_amount
    commission_amount = (
        (winning_amount * payload.commission_rate) / Decimal("100")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    net_payout = (winning_amount - commission_amount).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )

    return CommissionSubmitResponse(
        auction_id=auction.auction_id,
        title=auction.title,
        winning_bid_amount=winning_amount,
        commission_rate=payload.commission_rate,
        commission_amount=commission_amount,
        net_payout_amount=net_payout,
        status=effective_status,
    )