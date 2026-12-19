from pydantic import BaseModel, EmailStr, ConfigDict

"""CREATE"""
class CustomerBase(BaseModel):
    email: EmailStr
    phone: str | None = None
    address: str | None = None

class IndividualCustomerCreate(CustomerBase):
    first_name: str
    last_name: str
    tax_code: str

class BusinessCustomerCreate(CustomerBase):
    business_name: str
    vat_number: str
    pec: EmailStr | None = None
    sdi_code: str | None = None

"""RESPONSE"""
class CustomerResponse(CustomerBase):
    id: int
    customer_type: str
    model_config = ConfigDict(from_attributes=True)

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

class IndividualCustomerUpdate(CustomerBaseUpdate):
    first_name: str
    last_name: str
    tax_code: str

class BusinessCustomerUpdate(CustomerBaseUpdate):
    business_name: str
    vat_number: str
    pec: EmailStr | None
    sdi_code: str | None