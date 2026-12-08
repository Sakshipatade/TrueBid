from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.bid import Bid
from app.models.user import User
from app.schemas.leaderboard import LeaderboardResponse, TopBidderEntry

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])

dbSession = Annotated[Session, Depends(get_db)]
currentUser = Annotated[User, Depends(get_current_user)]


@router.get("/", response_model=LeaderboardResponse)
def get_leaderboard(
    _user: currentUser,
    db: dbSession,
    limit: int = Query(default=10, ge=1, le=50),
):
    bidder_stmt = (
        select(
            User.user_id,
            User.username,
            func.count(Bid.bid_id).label("total_bids"),
            func.max(Bid.bid_amount).label("highest_bid_amount"),
            func.sum(Bid.bid_amount).label("total_bid_volume"),
        )
        .join(Bid, Bid.user_id == User.user_id)
        .where(User.role == "bidder")
        .group_by(User.user_id, User.username)
        .order_by(func.sum(Bid.bid_amount).desc(), func.count(Bid.bid_id).desc())
        .limit(limit)
    )
    bidder_rows = db.execute(bidder_stmt).all()
    top_bidders = [
        TopBidderEntry(
            rank=idx,
            user_id=row.user_id,
            username=row.username,
            total_bids=row.total_bids,
            highest_bid_amount=row.highest_bid_amount or Decimal("0.00"),
            total_bid_volume=row.total_bid_volume or Decimal("0.00"),
        )
        for idx, row in enumerate(bidder_rows, start=1)
    ]

    return LeaderboardResponse(top_bidders=top_bidders)