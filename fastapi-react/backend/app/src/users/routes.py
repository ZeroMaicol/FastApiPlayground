from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.src.users.schemas import UserRegister, UserResponse, TokenResponse, UserLogin
from app.src.users.models import User
from app.src.users.exceptions import UserAlreadyExistsError, InvalidCredentialsError
from app.src.users.services import register_user as register_user_service, login_user as login_user_service
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/users", tags=["users"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user_data: UserRegister, db: Session = Depends(get_db)):
    try:
        user = register_user_service(db, user_data)
        return user
    except UserAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )

@router.post("/login", response_model=TokenResponse)
def login_user(user_data: UserLogin, db: Session = Depends(get_db)):
    try:
        return login_user_service(db, user_data)
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o password non corrette",
            headers={"WWW-Authenticate": "Bearer"}
        )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user



