from app.database import engine
from app.models.base import Base
from app.models.user import User
from app.models.auction import Auction
from app.models.auctioneer_profile import AuctioneerProfile
from app.models.bid import Bid

Base.metadata.create_all(bind=engine)
print("Table created successfully...")