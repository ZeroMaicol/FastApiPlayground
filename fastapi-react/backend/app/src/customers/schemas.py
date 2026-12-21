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
class CustomerResponse(CustomerBase):
    id: int
    customer_type: Literal["individual", "business"]

class IndividualCustomerResponse(CustomerResponse):
    first_name: str
    last_name: str
    tax_code: str
    assigned_user_id: int | None
    
class BusinessCustomerResponse(CustomerResponse):
    business_name: str
    vat_number: str
    pec: EmailStr | None = None
    sdi_code: str | None = None
    assigned_user_id: int | None

"""UPDATE"""
class CustomerBaseUpdate(BaseModel):
    email: EmailStr
    phone: str | None
    address: str | None
    model_config = ConfigDict(extra="forbid")

class IndividualCustomerUpdate(CustomerBaseUpdate):
    first_name: str
    last_name: str
    tax_code: str

class BusinessCustomerUpdate(CustomerBaseUpdate):
    business_name: str
    vat_number: str
    pec: EmailStr | None
    sdi_code: str | None