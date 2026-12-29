from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.src.users.schemas import UserResponse
from app.src.customers.schemas import (
    IndividualCustomerResponse,
    BusinessCustomerResponse,
)

class CustomerNoteBase(BaseModel):
    content: str = Field(min_length=1)
    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("La nota non può essere vuota")
        return value
    
class CustomerNoteCreate(CustomerNoteBase):
    pass

class CustomerNoteUpdate(CustomerNoteBase):
    pass

class CustomerNoteResponse(BaseModel):
    id: int
    content: str
    customer_id: int
    user_id: int | None
    user: UserResponse | None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

class RecentCustomerNoteResponse(CustomerNoteResponse):
    customer: IndividualCustomerResponse | BusinessCustomerResponse

class CustomerNoteStatistics(BaseModel):
    notes_today: int
    notes_last_7_days: int