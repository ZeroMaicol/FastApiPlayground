from sqlalchemy.orm import Session
from app.src.organizations.models import Organization
from app.src.organizations.exceptions import OrganizationAlreadyExistsError
from sqlalchemy import select

def _check_existing_name(
    db: Session,
    organization_name: str,
    organization_id: int
) -> None:
    query = select(Organization).where(
        Organization.name == organization_name,
        Organization.id != organization_id
    )

    if db.scalars(query).first():
        raise OrganizationAlreadyExistsError(
            "Esiste già un'organizzazione con questo nome"
        )

def get_organization(
    db: Session,
    organization_id: int
) -> Organization | None:
    return db.scalars(
        select(Organization).where(
            Organization.id == organization_id
        )
    ).first()

def update_organization(db: Session, organization_id: int, organization_name: str) -> Organization | None:
    try:
        organization = db.scalars(
            select(Organization).where(
                Organization.id == organization_id
            )
        ).first()
        if organization is None:
            return None
        _check_existing_name(db, organization_name, organization_id)
        organization.name = organization_name
        db.commit()
        db.refresh(organization)
        return organization
    except Exception:
        db.rollback()
        raise