from fastapi import APIRouter, status, HTTPException, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.src.users.models import User

from app.src.tasks.schemas import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
)

from app.src.tasks.models import Task

from app.src.customers.schemas import (
    IndividualCustomerResponse,
    BusinessCustomerResponse,
)

from app.src.tasks.services import (
    create_task as create_task_service,
    get_tasks as get_tasks_service,
    get_task_by_id as get_task_by_id_service,
    update_task as update_task_service,
    delete_task as delete_task_service,
)

from app.src.tasks.exceptions import (
    TaskNotFoundError,
    TaskCreationNotAllowedError,
    TaskNotAllowedError,
)

router = APIRouter(prefix="/tasks", tags=["tasks"])

def _task_to_response(task: Task) -> TaskResponse:
    return TaskResponse(
        id=task.id,
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        due_date=task.due_date,
        organization_id=task.organization_id,
        customer_id=task.customer_id,
        assigned_user_id=task.assigned_user_id,
        assigned_user=task.assigned_user,
        customer=_customer_to_response(task.customer) if task.customer else None,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )

def _customer_to_response(customer_data):
    if customer_data is None:
        return None

    if customer_data.customer_type == "individual":
        return IndividualCustomerResponse(
            id=customer_data.id,
            customer_type="individual",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address,
            first_name=customer_data.individual.first_name,
            last_name=customer_data.individual.last_name,
            tax_code=customer_data.individual.tax_code,
            assigned_user_id=customer_data.assigned_user_id,
            assigned_user=customer_data.assigned_user,
        )

    if customer_data.customer_type == "business":
        return BusinessCustomerResponse(
            id=customer_data.id,
            customer_type="business",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address,
            business_name=customer_data.business.business_name,
            vat_number=customer_data.business.vat_number,
            pec=customer_data.business.pec,
            sdi_code=customer_data.business.sdi_code,
            assigned_user_id=customer_data.assigned_user_id,
            assigned_user=customer_data.assigned_user,
        )

    raise ValueError("Tipologia di cliente non supportata")

@router.get("", response_model=list[TaskResponse])
def get_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tasks = get_tasks_service(
        db=db,
        organization_id=current_user.organization_id,
        user_id=current_user.id,
        user_role=current_user.role,
    )
    return [_task_to_response(task) for task in tasks]

@router.get("/{task_id}", response_model=TaskResponse)
def get_task_by_id(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        task = get_task_by_id_service(
            db=db,
            task_id=task_id,
            organization_id=current_user.organization_id,
            user_id=current_user.id,
            user_role=current_user.role,
        )
        return _task_to_response(task)

    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attività non trovata",
        )

@router.post(
    "",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        task = create_task_service(
            db=db,
            task_data=task_data,
            organization_id=current_user.organization_id,
            user_id=current_user.id,
            user_role=current_user.role,
        )
        return _task_to_response(task)

    except TaskCreationNotAllowedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non puoi assegnare un'attività a un altro dipendente",
        )

    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cliente o utente assegnato non trovato",
        )

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        task = update_task_service(
            db=db,
            task_id=task_id,
            task_data=task_data,
            organization_id=current_user.organization_id,
            user_id=current_user.id,
            user_role=current_user.role,
        )
        return _task_to_response(task)

    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attività, cliente o utente assegnato non trovato",
        )

    except TaskNotAllowedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Non puoi modificare questa attività o assegnarla a un altro dipendente",
        )

@router.delete(
    "/{task_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        delete_task_service(
            db=db,
            task_id=task_id,
            organization_id=current_user.organization_id,
            user_id=current_user.id,
            user_role=current_user.role,
        )

    except TaskNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attività non trovata",
        )