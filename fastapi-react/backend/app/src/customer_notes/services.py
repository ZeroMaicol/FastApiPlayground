from sqlalchemy import select
from sqlalchemy.orm import Session

from app.src.customer_notes.models import CustomerNote
from app.src.customer_notes.schemas import (
    CustomerNoteCreate,
    CustomerNoteUpdate,
)
from app.src.customer_notes.exceptions import (
    CustomerNoteCreationNotAllowedError,
    CustomerNoteNotFoundError,
    CustomerNoteNotAllowedError,
)
from app.src.customers.models import Customer
from app.src.customers.services import get_customer_by_id
from sqlalchemy.orm import Session, selectinload

def create_customer_note(
        db: Session,
        customer_id: int,
        note_data: CustomerNoteCreate,
        organization_id: int,
        user_id: int,
        user_role: str,
) -> CustomerNote:
    try:
        customer = get_customer_by_id(db, customer_id, organization_id)
        if customer is None:
            raise CustomerNoteNotFoundError
        if user_role == "employee" and customer.assigned_user_id != user_id:
            raise CustomerNoteCreationNotAllowedError
        note = CustomerNote(
            content=note_data.content,
            customer_id=customer_id,
            user_id=user_id
        )
        db.add(note)
        db.commit()
        db.refresh(note)
        return note

    except Exception:
        db.rollback()
        raise

def get_customer_notes(
    db: Session,
    customer_id: int,
    organization_id: int
) -> list[CustomerNote]:

    customer = get_customer_by_id(db, customer_id, organization_id)

    if customer is None:
        raise CustomerNoteNotFoundError

    notes = db.scalars(
        select(CustomerNote)
        .options(selectinload(CustomerNote.user))
        .where(CustomerNote.customer_id == customer_id)
        .order_by(CustomerNote.created_at.desc())
    ).all()

    return notes

def update_customer_note(
    db: Session,
    customer_id: int,
    note_id: int,
    note_data: CustomerNoteUpdate,
    organization_id: int,
    user_id: int,
    user_role: str,
) -> CustomerNote:
    try:
        note = db.scalars(
            select(CustomerNote)
            .join(Customer)
            .where(
                CustomerNote.id == note_id,
                CustomerNote.customer_id == customer_id,
                Customer.organization_id == organization_id
            )
        ).first()

        if note is None:
            raise CustomerNoteNotFoundError

        if user_role == "employee" and (
            note.user_id != user_id or
            note.customer.assigned_user_id != user_id
        ):
            raise CustomerNoteNotAllowedError
        
        note.content = note_data.content
        db.commit()
        db.refresh(note)
        return note
    except Exception:
        db.rollback()
        raise

def delete_customer_note(
    db: Session,
    customer_id: int,
    note_id: int,
    organization_id: int,
    user_id: int,
    user_role: str,
) -> None:
    try:
        note = db.scalars(
            select(CustomerNote)
            .join(Customer)
            .where(
                CustomerNote.id == note_id,
                CustomerNote.customer_id == customer_id,
                Customer.organization_id == organization_id
            )
        ).first()

        if note is None:
            raise CustomerNoteNotFoundError

        if user_role == "employee" and (
            note.user_id != user_id or
            note.customer.assigned_user_id != user_id
        ):
            raise CustomerNoteNotAllowedError

        db.delete(note)
        db.commit()

    except Exception:
        db.rollback()
        raise