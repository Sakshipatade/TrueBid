from datetime import datetime, timedelta, timezone
import os

from dotenv import load_dotenv
import jwt
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash

load_dotenv()

passwordHash = PasswordHash.recommended()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
if not JWT_SECRET_KEY:
    raise ValueError("JWT_SECRET_KEY is not set in .env file")

JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

def hash_password(plain_password:str) -> str:
    return passwordHash.hash(plain_password)

def verify_password(plain_password:str, hashed_password:str) -> bool:
    return passwordHash.verify(plain_password, hashed_password)


def create_access_token(user_id: int, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    user = {
        "sub": str(user_id),
        "role": role,
        "exp": expire,
    }
    return jwt.encode(user, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
    except InvalidTokenError as exc:
        raise ValueError("Invalid or expired token.") from exc