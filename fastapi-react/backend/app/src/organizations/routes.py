from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_current_admin
from app.src.users.models import User
from app.src.organizations.schemas import OrganizationResponse, OrganizationUpdate
from app.src.organizations.services import (
    get_organization as get_organization_service,
    update_organization as update_organization_service
)
from app.src.organizations.exceptions import OrganizationAlreadyExistsError


router = APIRouter(prefix="/organizations", tags=["organizations"])

@router.get("/me", response_model=OrganizationResponse)
def get_my_organization(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    organization = get_organization_service(
        db,
        current_user.organization_id
    )
    if organization is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organizzazione non trovata"
        )
    return organization

@router.patch("/me", response_model=OrganizationResponse)
def update_organization(
    organization_data: OrganizationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        organization = update_organization_service(
            db,
            current_user.organization_id,
            organization_data.name
        )

        if organization is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Organizzazione non trovata"
            )

        return organization

    except OrganizationAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )