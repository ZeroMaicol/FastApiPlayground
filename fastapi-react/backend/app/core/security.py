from pwdlib import PasswordHash
import jwt

from datetime import datetime, timedelta, timezone
from app.core.config import settings
from jwt.exceptions import InvalidTokenError as JWTInvalidTokenError
import secrets
import hmac
import hashlib

class InvalidTokenError(Exception):
    pass

password_hash = PasswordHash.recommended()

def hash_password(password: str) -> str:
    return password_hash.hash(password)

def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)

def create_access_token(user_id: int, organization_id: int, token_version: int) -> str:
    expire = datetime.now(timezone.utc) + (timedelta(minutes=settings.JWT_EXPIRATION))
    payload = {
        "sub": str(user_id), 
        "organization_id": organization_id,
        "exp": expire,
        "token_version": token_version
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(
            token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM]
        )
        user_id: str = payload.get("sub")
        organization_id: int = payload.get("organization_id")
        token_version: int = payload.get("token_version")
        if (
            not isinstance(user_id, str)
            or not user_id.isdigit()
            or not isinstance(organization_id, int)
            or isinstance(organization_id, bool)
            or not isinstance(token_version, int)
            or isinstance(token_version, bool)
            or token_version < 0
        ):
            raise InvalidTokenError
        return payload
    except JWTInvalidTokenError as exc:
        raise InvalidTokenError from exc

def create_csrf_token() -> str:
    token = secrets.token_urlsafe(32)
    signature = hmac.new(
        settings.CSRF_SECRET.encode(),
        token.encode(),
        hashlib.sha256
    ).hexdigest()
    return f"{token}.{signature}"


def verify_csrf_token(token: str) -> bool:
    try:
        random_token, signature = token.rsplit(".", 1)
        expected_signature = hmac.new(
            settings.CSRF_SECRET.encode(),
            random_token.encode(),
            hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(signature, expected_signature)
    except ValueError:
        return False