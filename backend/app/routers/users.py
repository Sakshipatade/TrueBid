from fastapi import Depends, APIRouter, status, Response, HTTPException

router = APIRouter(prefix="/users", tags=["Users"])