from datetime import datetime, timezone
from typing import Annotated
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_auctioneer
from app.models.auction import Auction
from app.models.bid import Bid
from app.models.user import User
from app.schemas.auctions import AuctionCreate, AuctionResponse, AuctionUpdate, WinnerInfo
from app.schemas.bids import AuctionBidItem

from app.dependencies import get_optional_current_user, require_auctioneer
from app.models.watchlist import WatchlistItem


router = APIRouter(prefix="/auctions", tags=["Auctions"])

dbSession = Annotated[Session, Depends(get_db)]
auctioneerUser = Annotated[User, Depends(require_auctioneer)]

optionalUser = Annotated[User | None, Depends(get_optional_current_user)]


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)

def build_auction_response(
    auction: Auction,
    db: Session,
    current_user_id: int | None = None,
) -> AuctionResponse:
    now = datetime.now(timezone.utc)
    end_dt = _as_utc(auction.auction_end_time)
    effective_status = (
        "ended" if auction.status == "active" and now >= end_dt else auction.status
    )

    bid_count = (
        db.scalar(select(func.count(Bid.bid_id)).where(Bid.auction_id == auction.auction_id))
        or 0
    )

    top_bid = db.scalar(
        select(Bid)
        .where(Bid.auction_id == auction.auction_id)
        .order_by(Bid.bid_amount.desc(), Bid.created_at.asc())
        .limit(1)
    )

    highest_bidder_id = top_bid.user_id if top_bid else None
    winning_bid_amount: Decimal | None = None
    winner_info: WinnerInfo | None = None

    if effective_status in {"closed", "ended", "completed"} and top_bid:
        winning_bid_amount = top_bid.bid_amount
        winner_user = db.get(User, top_bid.user_id)
        if winner_user:
            winner_info = WinnerInfo(
                user_id=winner_user.user_id,
                username=winner_user.username,
                email=winner_user.email,
                full_name=winner_user.username,
                winning_bid_amount=top_bid.bid_amount,
            )

    is_watched = False
    if current_user_id is not None:
        watched_id = db.scalar(
            select(WatchlistItem.watchlist_id).where(
                WatchlistItem.user_id == current_user_id,
                WatchlistItem.auction_id == auction.auction_id,
            )
        )
        is_watched = watched_id is not None

    return AuctionResponse(
        auction_id=auction.auction_id,
        user_id=auction.user_id,
        title=auction.title,
        description=auction.description,
        item_condition=auction.item_condition,
        starting_price=auction.starting_price,
        current_price=auction.current_price,
        status=effective_status,
        auction_start_time=auction.auction_start_time,
        auction_end_time=auction.auction_end_time,
        item_image=auction.item_image,
        created_at=auction.created_at,
        bid_count=bid_count,
        highest_bidder_id=highest_bidder_id,
        winning_bid_amount=winning_bid_amount,
        winner=winner_info,
        is_watched=is_watched,
    )

@router.post(
    "/",
    response_model=AuctionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_auction(
    payload: AuctionCreate,
    current_user: auctioneerUser,
    db: dbSession,
):
    auction = Auction(
        user_id=current_user.user_id,
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
        item_condition=payload.item_condition,
        starting_price=payload.starting_price,
        current_price=payload.starting_price,
        status="active",
        auction_start_time=payload.auction_start_time,
        auction_end_time=payload.auction_end_time,
        item_image=payload.item_image.strip() if payload.item_image else None,
    )
    db.add(auction)
    db.commit()
    db.refresh(auction)
    return build_auction_response(auction, db)


@router.get("/", response_model=list[AuctionResponse])
def list_auctions(
    db: dbSession,
    current_user: optionalUser,
    auction_status: str | None = Query(default=None, alias="status"),
    item_condition: str | None = Query(default=None),
    search: str | None = Query(default=None, min_length=1, max_length=120),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
):
    stmt = select(Auction).order_by(Auction.created_at.desc())
    if auction_status:
        stmt = stmt.where(Auction.status == auction_status)
    if item_condition:
        stmt = stmt.where(Auction.item_condition == item_condition)
    if search and search.strip():
        stmt = stmt.where(Auction.title.ilike(f"%{search.strip()}%"))

    auctions = list(db.scalars(stmt.offset(skip).limit(limit)).all())
    uid = current_user.user_id if current_user else None
    return [build_auction_response(a, db, uid) for a in auctions]


@router.get("/my", response_model=list[AuctionResponse])
def list_my_auctions(
    current_user: auctioneerUser,
    db: dbSession,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
):
    stmt = (
        select(Auction)
        .where(Auction.user_id == current_user.user_id)
        .order_by(Auction.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    auctions = list(db.scalars(stmt).all())
    return [build_auction_response(a, db, current_user.user_id) for a in auctions]


@router.get("/{auction_id}", response_model=AuctionResponse)
def get_auction(
    auction_id: int,
    db: dbSession,
    current_user: optionalUser,
):
    auction = db.get(Auction, auction_id)
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )
    uid = current_user.user_id if current_user else None
    return build_auction_response(auction, db, uid)


@router.patch("/{auction_id}", response_model=AuctionResponse)
def update_auction(
    auction_id: int,
    payload: AuctionUpdate,
    current_user: auctioneerUser,
    db: dbSession,
):
    auction = db.get(Auction, auction_id)
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )

    if auction.user_id != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own auctions.",
        )

    if auction.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active auctions can be updated.",
        )

    update_data = payload.model_dump(exclude_unset=True)

    if "title" in update_data and update_data["title"] is not None:
        clean_title = update_data["title"].strip()
        if not clean_title:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Title cannot be empty or whitespace.",
            )
        update_data["title"] = clean_title

    if (
        "auction_end_time" in update_data
        and update_data["auction_end_time"] is not None
        and update_data["auction_end_time"] <= auction.auction_start_time
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Auction end time must be greater than auction start time.",
        )

    for field, value in update_data.items():
        setattr(auction, field, value)

    db.commit()
    db.refresh(auction)
    return build_auction_response(auction, db)


@router.get("/{auction_id}/bids", response_model=list[AuctionBidItem])
def list_bids_for_auction(auction_id: int, db: dbSession):
    auction = db.get(Auction, auction_id)
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )

    stmt = (
        select(Bid, User.username)
        .join(User, Bid.user_id == User.user_id)
        .where(Bid.auction_id == auction_id)
        .order_by(Bid.bid_amount.desc(), Bid.created_at.asc())
    )
    rows = db.execute(stmt).all()
    return [
        AuctionBidItem(
            bid_id=bid.bid_id,
            auction_id=bid.auction_id,
            user_id=bid.user_id,
            username=username,
            bid_amount=bid.bid_amount,
            created_at=bid.created_at,
        )
        for bid, username in rows
    ]


@router.patch("/{auction_id}/close", response_model=AuctionResponse)
def close_auction(
    auction_id: int,
    current_user: auctioneerUser,
    db: dbSession,
):
    auction = db.get(Auction, auction_id)
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )

    if auction.user_id != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only close your own auctions.",
        )

    if auction.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Auction is already closed.",
        )

    auction.status = "closed"
    db.commit()
    db.refresh(auction)
    return build_auction_response(auction, db)


@router.delete("/{auction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_auction(
    auction_id: int,
    current_user: auctioneerUser,
    db: dbSession,
):
    auction = db.get(Auction, auction_id)
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )

    if auction.user_id != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own auctions.",
        )

    if auction.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only active auctions can be deleted.",
        )

    has_bids = (
        db.scalar(
            select(func.count(Bid.bid_id)).where(Bid.auction_id == auction.auction_id)
        )
        or 0
    )
    if has_bids > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete an auction that already has bids. Close it instead.",
        )

    db.delete(auction)
    db.commit()
    return None