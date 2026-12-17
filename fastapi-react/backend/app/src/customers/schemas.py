from pydantic import BaseModel, EmailStr, ConfigDict

class CustomerBase(BaseModel):
    name: str
    email: EmailStr
    phone: str | None = None
    address: str | None = None

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(CustomerBase):
    phone: str
    address: str

class CustomerPartialUpdate(BaseModel):
    name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    address: str | None = None

class CustomerResponse(CustomerBase):
    id: int
    model_config = ConfigDict(from_attributes=True)