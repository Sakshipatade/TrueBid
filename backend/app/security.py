from pwdlib import PasswordHash

passwordHash = PasswordHash.recommended()

def hash_password(plain_password:str) -> str:
    return passwordHash.hash(plain_password)

def verify_password(plain_password:str, hashed_password:str) -> bool:
    return passwordHash.verify(plain_password, hashed_password)