from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Literal

"""CREATE"""
class CustomerBase(BaseModel):
    email: EmailStr
    phone: str | None = None
    address: str | None = None
    model_config = ConfigDict(extra="forbid")

class IndividualCustomerCreate(CustomerBase):
    first_name: str
    last_name: str
    tax_code: str

class BusinessCustomerCreate(CustomerBase):
    business_name: str
    vat_number: str
    pec: EmailStr | None = None
    sdi_code: str | None = None

class CustomerAssign(BaseModel):
    user_id: int | None = None


"""RESPONSE"""
class AssignedUserResponse(BaseModel):
    id: int
    email: EmailStr
    role: str
    model_config = ConfigDict(from_attributes=True)

class CustomerResponse(CustomerBase):
    id: int
    assigned_user_id: int | None
    assigned_user: AssignedUserResponse | None = None
    customer_type: Literal["individual", "business"]

class IndividualCustomerResponse(CustomerResponse):
    first_name: str
    last_name: str
    tax_code: str
    
class BusinessCustomerResponse(CustomerResponse):
    business_name: str
    vat_number: str
    pec: EmailStr | None = None
    sdi_code: str | None = None

"""UPDATE"""
class CustomerBaseUpdate(BaseModel):
    email: EmailStr
    phone: str | None
    address: str | None
    model_config = ConfigDict(extra="forbid")

class IndividualCustomerUpdate(CustomerBaseUpdate):
    customer_type: Literal["individual"]
    first_name: str
    last_name: str
    tax_code: str

class BusinessCustomerUpdate(CustomerBaseUpdate):
    customer_type: Literal["business"]
    business_name: str
    vat_number: str
    pec: EmailStr | None
    sdi_code: str | None