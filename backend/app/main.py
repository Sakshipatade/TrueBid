from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine
from app.models.base import Base
from app.models import auction, bid, user 
from app.routers import auctions as auction_router
from app.routers import auth as auth_router
from app.routers import bids as bids_router
from app.routers import users as users_router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="TrueBid API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to your frontend origin(s) in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(users_router.router)
app.include_router(auction_router.router)
app.include_router(bids_router.router)