from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token, InvalidTokenError
from app.src.users.models import User
from app.src.users.services import get_user

oauth2_scheme = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(oauth2_scheme) , db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = decode_access_token(token)
        user_id = int(payload["sub"])
        organization_id = int(payload["organization_id"])
        token_version = payload["token_version"]
    except (InvalidTokenError, ValueError, KeyError):
        raise credentials_exception
    user = get_user(db, user_id)
    if user is None or user.organization_id != organization_id:
        raise credentials_exception
    if user.token_version != token_version:
        raise credentials_exception
    return user

def get_current_admin(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non hai i permessi necessari"
        )
    return current_user
