from pydantic import BaseModel


class CustomerStats(BaseModel):
    total: int


class TaskPriorityStats(BaseModel):
    low: int
    medium: int
    high: int


class TaskStats(BaseModel):
    total: int
    todo: int
    in_progress: int
    completed: int
    overdue: int
    due_soon: int
    by_priority: TaskPriorityStats


class DashboardSummary(BaseModel):
    customers: CustomerStats
    tasks: TaskStats