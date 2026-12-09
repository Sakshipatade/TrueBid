from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_bidder
from app.models.auction import Auction
from app.models.bid import Bid
from app.models.user import User
from app.schemas.bids import BidCreate, BidResponse, WonAuctionResponse

router = APIRouter(prefix="/bids", tags=["Bids"])

dbSession = Annotated[Session, Depends(get_db)]
bidderUser = Annotated[User, Depends(require_bidder)]


@router.post("/", response_model=BidResponse, status_code=status.HTTP_201_CREATED)
def place_bid(payload: BidCreate, current_user: bidderUser, db: dbSession):
    auction = db.scalar(
        select(Auction)
        .where(Auction.auction_id == payload.auction_id)
        .with_for_update()
    )
    if not auction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction not found.",
        )

    now = datetime.now(timezone.utc)
    if auction.status != "active" or now >= auction.auction_end_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This auction is closed or has ended.",
        )

    if now < auction.auction_start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This auction has not started yet.",
        )

    highest_bid = db.scalar(
        select(Bid)
        .where(Bid.auction_id == auction.auction_id)
        .order_by(Bid.bid_amount.desc(), Bid.created_at.desc())
        .limit(1)
    )

    if highest_bid is None:
        if payload.bid_amount < auction.starting_price:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"First bid must be at least {auction.starting_price}.",
            )
    else:
        if highest_bid.user_id == current_user.user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You already hold the highest bid on this auction.",
            )
        if payload.bid_amount <= auction.current_price:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Bid must be higher than current price ({auction.current_price}).",
            )

    bid = Bid(
        auction_id=auction.auction_id,
        user_id=current_user.user_id,
        bid_amount=payload.bid_amount,
    )
    auction.current_price = payload.bid_amount

    db.add(bid)
    db.commit()
    db.refresh(bid)
    return bid


@router.get("/my", response_model=list[BidResponse])
def list_my_bids(current_user: bidderUser, db: dbSession):
    stmt = (
        select(Bid)
        .where(Bid.user_id == current_user.user_id)
        .order_by(Bid.created_at.desc())
    )
    return list(db.scalars(stmt).all())


@router.get("/auction/{auction_id}", response_model=list[BidResponse])
def list_auction_bids(auction_id: int, db: dbSession):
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
        BidResponse(
            bid_id=bid.bid_id,
            auction_id=bid.auction_id,
            user_id=bid.user_id,
            username=username,
            bid_amount=bid.bid_amount,
            created_at=bid.created_at,
        )
        for bid, username in rows
    ]


@router.get("/won", response_model=list[WonAuctionResponse])
def list_won_auctions(current_user: bidderUser, db: dbSession):
    now = datetime.now(timezone.utc)
    auctions = list(db.scalars(select(Auction)).all())
    won_items: list[WonAuctionResponse] = []

    for auction in auctions:
        effective_status = (
            "ended"
            if auction.status == "active" and now >= auction.auction_end_time
            else auction.status
        )
        if effective_status not in {"closed", "ended", "completed"}:
            continue

        top_bid = db.scalar(
            select(Bid)
            .where(Bid.auction_id == auction.auction_id)
            .order_by(Bid.bid_amount.desc(), Bid.created_at.asc())
            .limit(1)
        )
        if top_bid and top_bid.user_id == current_user.user_id:
            won_items.append(
                WonAuctionResponse(
                    auction_id=auction.auction_id,
                    title=auction.title,
                    item_condition=auction.item_condition,
                    item_image=auction.item_image,
                    winning_bid_amount=top_bid.bid_amount,
                    status=effective_status,
                    auction_end_time=auction.auction_end_time,
                )
            )

    return won_items