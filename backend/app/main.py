from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import engine
from app.models import auction, auctioneer_profile, bid, user, watchlist
from app.models.base import Base
from app.routers import auctions as auction_router
from app.routers import auth as auth_router
from app.routers import bids as bids_router
from app.routers import commission as commission_router
from app.routers import leaderboard as leaderboard_router
from app.routers import uploads
from app.routers import users as users_router
from app.routers import watchlist as watchlist_router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="TrueBid API", version="1.0.0")

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://truebid22.netlify.app",
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



app.include_router(auth_router.router)
app.include_router(users_router.router)
app.include_router(auction_router.router)
app.include_router(bids_router.router)
app.include_router(watchlist_router.router)
app.include_router(leaderboard_router.router)
app.include_router(commission_router.router)
app.include_router(uploads.router)

AUCTION_UPLOAD_DIR = Path("uploads/auctions")
AUCTION_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount(
    "/uploads/auctions",
    StaticFiles(directory=AUCTION_UPLOAD_DIR),
    name="auction-uploads",
)