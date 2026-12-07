from app.schemas.auth import LoginRequest, LoginResponse
from fastapi import Depends, APIRouter

router = APIRouter(prefix="/auth", tags=["Auth"])