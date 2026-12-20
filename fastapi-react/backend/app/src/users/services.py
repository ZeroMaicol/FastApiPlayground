from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.src.users.models import User
from app.src.users.schemas import UserRegister, UserLogin, TokenResponse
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
            organization_id=org.id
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
    token = create_access_token(user.id, user.organization_id)
    return TokenResponse(
        access_token=token,
        token_type="bearer"
    )

def get_user(db: Session, user_id: int) -> User | None:
    return db.scalars(select(User).where(User.id == user_id)).first()