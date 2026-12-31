from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.src.users.schemas import UserRegister, UserResponse, TokenResponse, UserLogin, EmployeeCreate, EmployeeUpdate, UserProfileUpdate
from app.src.users.models import User
from app.src.users.exceptions import UserAlreadyExistsError, InvalidCredentialsError
from app.src.users.services import (
    register_user as register_user_service, 
    login_user as login_user_service,
    create_employee as create_employee_service,
    get_users as get_users_service,
    update_employee as update_employee_service,
    delete_employee as delete_employee_service,
    update_user_profile as update_user_profile_service
)
from app.core.dependencies import get_current_user, get_current_admin
from app.core.config import settings
from app.core.security import create_csrf_token

router = APIRouter(prefix="/users", tags=["users"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user_data: UserRegister, db: Session = Depends(get_db)):
    try:
        return register_user_service(db, user_data)
    except UserAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )

@router.post("/employees", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_employee(user_data: EmployeeCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    try:
        return create_employee_service(db, user_data, current_user.organization_id)
    except UserAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )
    
@router.post("/login")
def login_user(
    user_data: UserLogin,
    response: Response,
    db: Session = Depends(get_db)
):
    try:
        token = login_user_service(db, user_data)
        response.set_cookie(
            key="access_token",
            value=token.access_token,
            httponly=True,
            secure=settings.COOKIE_SECURE,
            samesite="none",
            max_age=settings.JWT_EXPIRATION * 60,
            path="/"
        )
        return {"message": "Login effettuato"}
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o password non corrette"
        )

@router.post("/logout")
def logout_user(response: Response):
    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="none",
        path="/"
    )
    response.delete_cookie(
        key="csrf_token",
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite="none",
        path="/"
    )
    return {"message": "Logout effettuato"}

@router.get("/csrf")
def get_csrf_token(response: Response):
    csrf_token = create_csrf_token()
    response.set_cookie(
        key="csrf_token",
        value=csrf_token,
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite="none",
        max_age=settings.JWT_EXPIRATION * 60,
        path="/"
    )
    return {"message": "CSRF token generated"}

@router.get("/", response_model=list[UserResponse])
def get_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    return get_users_service(db, current_user.organization_id)

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.patch("/me", response_model=UserResponse)
def update_user_profile(user_data: UserProfileUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        user = update_user_profile_service(
            db,
            current_user.id,
            user_data,
            current_user.organization_id
        )
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Utente non trovato"
            )
        return user
    except UserAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )

@router.patch("/{user_id}", response_model=UserResponse)
def update_employee(user_id: int, employee_data: EmployeeUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    try:
        employee = update_employee_service(
            db,
            user_id,
            employee_data,
            current_user.organization_id
        )
        if employee is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Utente non trovato"
            )
        return employee
    except UserAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        deleted = delete_employee_service(
            db,
            user_id,
            current_user.organization_id,
            current_user.id
        )

        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee non trovato"
            )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )

