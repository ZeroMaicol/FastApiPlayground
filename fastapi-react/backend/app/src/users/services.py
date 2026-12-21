from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.src.users.models import User
from app.src.users.schemas import UserRegister, UserLogin, TokenResponse, EmployeeCreate, EmployeeUpdate, UserProfileUpdate
from app.src.organizations.models import Organization
from app.core.security import hash_password
from app.src.users.exceptions import UserAlreadyExistsError, InvalidCredentialsError
from sqlalchemy import select
from app.core.security import verify_password, create_access_token

def _check_existing_email(
        db: Session, 
        email: str,
        user_id: int | None = None
) -> None:
    query = select(User).where(User.email == email)
    if user_id is not None:
        query = query.where(User.id != user_id)
    if db.scalars(query).first():
        raise UserAlreadyExistsError(
            "Esiste già un utente con questa email"
        )
    
def register_user(db: Session, user_data: UserRegister) -> User:
    try:
        _check_existing_email(db, user_data.email)
        org = Organization(name=user_data.organization_name)
        db.add(org)
        db.flush()
        user = User(
            email=user_data.email, 
            password_hash=hash_password(user_data.password), 
            organization_id=org.id,
            role="admin"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
    except IntegrityError:
        db.rollback()
        raise UserAlreadyExistsError("Email già registrata")
    except Exception:
        db.rollback()
        raise

def login_user(db: Session, user_data: UserLogin) -> TokenResponse:
    user = db.scalars(select(User).where(User.email == user_data.email)).first()
    if user is None:
        raise InvalidCredentialsError
    if not verify_password(user_data.password, user.password_hash):
        raise InvalidCredentialsError
    token = create_access_token(user.id, user.organization_id, user.token_version)
    return TokenResponse(
        access_token=token,
        token_type="bearer"
    )

def get_user(db: Session, user_id: int) -> User | None:
    return db.scalars(select(User).where(User.id == user_id)).first()

def get_users(db: Session, organization_id: int) -> list[User]:
    return db.scalars(
        select(User).where(
            User.organization_id == organization_id
        )
    ).all()

def update_user_profile(db: Session, user_id: int, user_data: UserProfileUpdate, organization_id: int) -> User | None:
    try:
        user = db.scalars(
            select(User).where(
                User.id == user_id,
                User.organization_id == organization_id
            )
        ).first()
        if user is None:
            return None
        if user_data.email is not None:
            _check_existing_email(db, user_data.email, user_id)
            user.email = user_data.email
        if user_data.password is not None:
            user.password_hash = hash_password(user_data.password)
            user.token_version += 1
        db.commit()
        db.refresh(user)
        return user
    except IntegrityError:
        db.rollback()
        raise UserAlreadyExistsError("Email già registrata")
    except Exception:
        db.rollback()
        raise

def create_employee(db: Session, employee_data: EmployeeCreate, organization_id: int) -> User:
    try:
        _check_existing_email(db, employee_data.email)
        employee = User(
            email=employee_data.email,
            password_hash=hash_password(employee_data.password),
            organization_id=organization_id,
            role="employee"
        )
        db.add(employee)
        db.commit()
        db.refresh(employee)
        return employee
    except IntegrityError:
        db.rollback()
        raise UserAlreadyExistsError("Email già registrata")
    except Exception:
        db.rollback()
        raise

def update_employee(db: Session, user_id: int, employee_data: EmployeeUpdate, organization_id: int) -> User | None:
    try:
        employee = db.scalars(
            select(User).where(
                User.id == user_id,
                User.organization_id == organization_id
            )
        ).first()
        if employee is None:
            return None
        if employee_data.email is not None:
            _check_existing_email(db, employee_data.email, user_id)
            employee.email = employee_data.email
        if employee_data.password is not None:
            employee.password_hash = hash_password(employee_data.password)
        db.commit()
        db.refresh(employee)
        return employee
    except IntegrityError:
        db.rollback()
        raise UserAlreadyExistsError("Email già registrata")
    except Exception:
        db.rollback()
        raise

def delete_employee(db: Session, user_id: int, organization_id: int, current_user_id: int) -> bool:
    try:
        if user_id == current_user_id:
            raise ValueError("Non puoi eliminare il tuo account")
        employee = db.scalars(
            select(User).where(
                User.id == user_id,
                User.organization_id == organization_id,
                User.role=="employee"
            )
        ).first()
        if employee is None:
            return False
        db.delete(employee)
        db.commit()
        return True
    except IntegrityError:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise