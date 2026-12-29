from fastapi import APIRouter, status, HTTPException, Depends
from app.core.database import get_db
from sqlalchemy.orm import Session

from app.src.customer_notes.schemas import (
    CustomerNoteUpdate,
    CustomerNoteCreate,
    CustomerNoteResponse,
    RecentCustomerNoteResponse,
    CustomerNoteStatistics,
)
from app.src.customer_notes.services import (
    create_customer_note as create_customer_note_service,
    get_customer_notes as get_customer_notes_service,
    delete_customer_note as delete_customer_note_service,
    update_customer_note as update_customer_note_service,
    get_recent_customer_notes as get_recent_customer_notes_service,
    get_customer_note_statistics as get_customer_note_statistics_service,
)

from app.src.users.models import User
from app.core.dependencies import get_current_user

from app.src.customer_notes.exceptions import (
    CustomerNoteNotAllowedError,
    CustomerNoteNotFoundError,
    CustomerNoteCreationNotAllowedError,
)
from app.src.customers.routes import _customer_to_response

router = APIRouter(prefix="/customers/{customer_id}/notes", tags=["customer_notes"])
activity_router = APIRouter(prefix="/customer-notes", tags=["customer_notes"])


@router.post(
    "", response_model=CustomerNoteResponse, status_code=status.HTTP_201_CREATED
)
def create_customer_note(
    customer_id: int,
    note_data: CustomerNoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        note = create_customer_note_service(
            db,
            customer_id,
            note_data,
            current_user.organization_id,
            current_user.id,
            current_user.role,
        )
        return note
    except CustomerNoteCreationNotAllowedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non puoi aggiungere note a un cliente non assegnato a te",
        )
    except CustomerNoteNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Cliente non trovato"
        )


@router.get("", response_model=list[CustomerNoteResponse])
def get_customer_notes(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        notes = get_customer_notes_service(
            db, customer_id, current_user.organization_id
        )
        return notes
    except CustomerNoteNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Cliente non trovato"
        )


@activity_router.get("/recent", response_model=list[RecentCustomerNoteResponse])
def get_recent_customer_notes(
    limit: int = 5,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notes = get_recent_customer_notes_service(
        db=db,
        organization_id=current_user.organization_id,
        user_id=current_user.id,
        limit=limit,
    )
    return [
        RecentCustomerNoteResponse(
            id=note.id,
            content=note.content,
            customer_id=note.customer_id,
            user_id=note.user_id,
            user=note.user,
            created_at=note.created_at,
            updated_at=note.updated_at,
            customer=_customer_to_response(note.customer),
        )
        for note in notes
    ]


@activity_router.get(
    "/statistics",
    response_model=CustomerNoteStatistics,
)
def get_note_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_customer_note_statistics_service(
        db=db,
        organization_id=current_user.organization_id,
        user_id=current_user.id,
    )


@router.put("/{note_id}", response_model=CustomerNoteResponse)
def update_customer_note(
    customer_id: int,
    note_id: int,
    note_data: CustomerNoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        note = update_customer_note_service(
            db,
            customer_id,
            note_id,
            note_data,
            current_user.organization_id,
            current_user.id,
            current_user.role,
        )
        return note

    except CustomerNoteNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Nota non trovata"
        )

    except CustomerNoteNotAllowedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non puoi modificare questa nota",
        )


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer_note(
    customer_id: int,
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        delete_customer_note_service(
            db,
            customer_id,
            note_id,
            current_user.organization_id,
            current_user.id,
            current_user.role,
        )
    except CustomerNoteNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Nota non trovata"
        )

    except CustomerNoteNotAllowedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non puoi eliminare questa nota",
        )
