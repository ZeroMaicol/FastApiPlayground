from pydantic import BaseModel, EmailStr, ConfigDict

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