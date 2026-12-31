from datetime import datetime, timedelta, timezone

from sqlalchemy import func, case
from sqlalchemy.orm import Session

from app.src.customers.models import Customer
from app.src.tasks.models import Task


def get_dashboard_summary(
    db: Session,
    organization_id: int,
    user_id: int,
    user_role: str,
):
    now = datetime.now(timezone.utc)
    next_week = now + timedelta(days=7)

    customers_query = db.query(func.count(Customer.id)).filter(
        Customer.organization_id == organization_id
    )

    tasks_query = db.query(Task).filter(Task.organization_id == organization_id)

    if user_role == "employee":
        customers_query = customers_query.filter(Customer.assigned_user_id == user_id)

        tasks_query = tasks_query.filter(Task.assigned_user_id == user_id)

    task_counts = tasks_query.with_entities(
        func.count(Task.id).label("total"),
        func.sum(case((Task.status == "todo", 1), else_=0)).label("todo"),
        func.sum(case((Task.status == "in_progress", 1), else_=0)).label("in_progress"),
        func.sum(case((Task.status == "completed", 1), else_=0)).label("completed"),
        func.sum(
            case(
                (
                    (Task.status != "completed") & (Task.due_date < now),
                    1,
                ),
                else_=0,
            )
        ).label("overdue"),
        func.sum(
            case(
                (
                    (Task.status != "completed")
                    & (Task.due_date >= now)
                    & (Task.due_date <= next_week),
                    1,
                ),
                else_=0,
            )
        ).label("due_soon"),
        func.sum(case((Task.priority == "low", 1), else_=0)).label("low"),
        func.sum(case((Task.priority == "medium", 1), else_=0)).label("medium"),
        func.sum(case((Task.priority == "high", 1), else_=0)).label("high"),
    ).one()

    return {
        "customers": {
            "total": customers_query.scalar(),
        },
        "tasks": {
            "total": task_counts.total,
            "todo": task_counts.todo or 0,
            "in_progress": task_counts.in_progress or 0,
            "completed": task_counts.completed or 0,
            "overdue": task_counts.overdue or 0,
            "due_soon": task_counts.due_soon or 0,
            "by_priority": {
                "low": task_counts.low or 0,
                "medium": task_counts.medium or 0,
                "high": task_counts.high or 0,
            },
        },
    }
