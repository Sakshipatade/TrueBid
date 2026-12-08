from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.auction import Auction
from app.models.user import User
from app.models.watchlist import WatchlistItem
from app.schemas.watchlist import WatchlistAuctionItem, WatchlistToggleResponse

router = APIRouter(prefix="/watchlist", tags=["Watchlist"])

dbSession = Annotated[Session, Depends(get_db)]
currentUser = Annotated[User, Depends(get_current_user)]


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.get("/", response_model=list[WatchlistAuctionItem])
def get_my_watchlist(current_user: currentUser, db: dbSession):
    now = datetime.now(timezone.utc)
    stmt = (
        select(WatchlistItem, Auction)
        .join(Auction, WatchlistItem.auction_id == Auction.auction_id)
        .where(WatchlistItem.user_id == current_user.user_id)
        .order_by(WatchlistItem.created_at.desc())
    )
    rows = db.execute(stmt).all()
    items: list[WatchlistAuctionItem] = []

    for watch, auction in rows:
        end_dt = _as_utc(auction.auction_end_time)
        effective_status = (
            "ended" if auction.status == "active" and now >= end_dt else auction.status
        )
        items.append(
            WatchlistAuctionItem(
                watchlist_id=watch.watchlist_id,
                auction_id=auction.auction_id,
                title=auction.title,
                item_condition=auction.item_condition,
                starting_price=auction.starting_price,
                current_price=auction.current_price,
                status=effective_status,
                auction_end_time=auction.auction_end_time,
                item_image=auction.item_image,
                added_at=watch.created_at,
            )
        )
    return items


@router.post("/{auction_id}", response_model=WatchlistToggleResponse)
def toggle_watchlist(auction_id: int, current_user: currentUser, db: dbSession):
    auction = db.get(Auction, auction_id)
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )

    existing = db.scalar(
        select(WatchlistItem).where(
            WatchlistItem.user_id == current_user.user_id,
            WatchlistItem.auction_id == auction_id,
        )
    )

    if existing:
        db.delete(existing)
        db.commit()
        return WatchlistToggleResponse(
            auction_id=auction_id,
            watched=False,
            message="Removed from watchlist.",
        )

    watch_item = WatchlistItem(user_id=current_user.user_id, auction_id=auction_id)
    db.add(watch_item)
    db.commit()
    return WatchlistToggleResponse(
        auction_id=auction_id,
        watched=True,
        message="Added to watchlist.",
    )