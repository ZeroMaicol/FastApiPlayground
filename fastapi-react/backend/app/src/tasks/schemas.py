from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from app.src.customers.schemas import (
    AssignedUserResponse,
    IndividualCustomerResponse,
    BusinessCustomerResponse,
)

TaskStatus = Literal["todo", "in_progress", "completed"]
TaskPriority = Literal["low", "medium", "high"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str | None = None
    status: TaskStatus = "todo"
    priority: TaskPriority = "medium"
    due_date: datetime | None = None
    customer_id: int | None = None
    assigned_user_id: int | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    due_date: datetime | None = None
    customer_id: int | None = None
    assigned_user_id: int | None = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    due_date: datetime | None
    organization_id: int
    customer_id: int | None
    customer: IndividualCustomerResponse | BusinessCustomerResponse | None = None
    assigned_user_id: int | None
    assigned_user: AssignedUserResponse | None
    created_at: datetime
    updated_at: datetime
