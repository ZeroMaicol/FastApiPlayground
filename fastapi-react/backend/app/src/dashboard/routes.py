from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.src.dashboard.schemas import DashboardSummary
from app.src.dashboard.services import get_dashboard_summary
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.src.users.models import User


router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_dashboard_summary(
        db=db,
        organization_id=current_user.organization_id,
        user_id=current_user.id,
        user_role=current_user.role,
    )