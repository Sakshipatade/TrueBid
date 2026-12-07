from fastapi import FastAPI
from app.routers import users, auctions, auth

app = FastAPI()

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(auctions.router)

