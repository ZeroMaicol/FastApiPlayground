from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.sql import Select

from app.src.customers.models import Customer
from app.src.customers.services import get_customer_by_id
from app.src.tasks.exceptions import (
    TaskCreationNotAllowedError,
    TaskNotAllowedError,
    TaskNotFoundError,
)
from app.src.tasks.models import Task
from app.src.tasks.schemas import TaskCreate, TaskUpdate
from app.src.users.models import User


def validate_task_assignment(
    db: Session,
    organization_id: int,
    customer_id: int | None,
    assigned_user_id: int | None,
) -> None:

    if customer_id is not None:
        customer = get_customer_by_id(db, customer_id, organization_id)
        if customer is None:
            raise TaskNotFoundError

    if assigned_user_id is not None:
        user = db.scalar(
            select(User).where(
                User.id == assigned_user_id,
                User.organization_id == organization_id,
            )
        )

        if user is None:
            raise TaskNotFoundError


def create_task(
    db: Session,
    task_data: TaskCreate,
    organization_id: int,
    user_id: int,
    user_role: str,
) -> Task:
    try:
        assigned_user_id = task_data.assigned_user_id

        # Gli employee possono assegnare attività soltanto a sé stessi
        if user_role == "employee":
            if assigned_user_id not in (None, user_id):
                raise TaskCreationNotAllowedError

            assigned_user_id = user_id

        validate_task_assignment(
            db=db,
            organization_id=organization_id,
            customer_id=task_data.customer_id,
            assigned_user_id=assigned_user_id,
        )

        task = Task(
            **task_data.model_dump(exclude={"assigned_user_id"}),
            organization_id=organization_id,
            assigned_user_id=assigned_user_id,
        )

        db.add(task)
        db.commit()
        db.refresh(task)
        return task

    except Exception:
        db.rollback()
        raise

def get_tasks_to_query(
    organization_id: int,
    user_id: int,
    user_role: str,
) -> Select[Task]:

    query = (
        select(Task)
        .options(selectinload(Task.customer), selectinload(Task.assigned_user))
        .where(Task.organization_id == organization_id)
    )

    if user_role == "employee":
        query = query.where(Task.assigned_user_id == user_id)

    return query

def get_tasks(
    db: Session,
    organization_id: int,
    user_id: int,
    user_role: str,
) -> list[Task]:

    query = get_tasks_to_query(organization_id, user_id, user_role)
    tasks = db.scalars(
        query.order_by(Task.due_date.asc().nullslast(), Task.created_at.desc())
    ).all()

    return tasks


def get_task_by_id(
    db: Session,
    task_id: int,
    organization_id: int,
    user_id: int,
    user_role: str,
) -> Task:

    query = get_tasks_to_query(organization_id, user_id, user_role)

    task = db.scalars(
        query.where(Task.id == task_id)
    ).first()

    if task is None:
        raise TaskNotFoundError

    return task

def update_task(
    db: Session,
    task_id: int,
    task_data: TaskUpdate,
    organization_id: int,
    user_id: int,
    user_role: str,
) -> Task:
    try:
        task = get_task_by_id(
            db=db,
            task_id=task_id,
            organization_id=organization_id,
            user_id=user_id,
            user_role=user_role,
        )

        update_data = task_data.model_dump(exclude_unset=True)

        assigned_user_id = update_data.get(
            "assigned_user_id",
            task.assigned_user_id,
        )

        if user_role == "employee":
            if assigned_user_id not in (None, user_id):
                raise TaskNotAllowedError

            assigned_user_id = user_id

        validate_task_assignment(
            db=db,
            organization_id=organization_id,
            customer_id=update_data.get("customer_id", task.customer_id),
            assigned_user_id=assigned_user_id,
        )

        update_data["assigned_user_id"] = assigned_user_id

        for field, value in update_data.items():
            setattr(task, field, value)

        db.commit()
        db.refresh(task)

        return task

    except Exception:
        db.rollback()
        raise

def delete_task(
    db: Session,
    task_id: int,
    organization_id: int,
    user_id: int,
    user_role: str,
) -> None:
    try:
        task = get_task_by_id(
            db=db,
            task_id=task_id,
            organization_id=organization_id,
            user_id=user_id,
            user_role=user_role,
        )

        db.delete(task)
        db.commit()

    except Exception:
        db.rollback()
        raise
