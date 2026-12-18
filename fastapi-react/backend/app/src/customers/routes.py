from fastapi import APIRouter, status, HTTPException, Depends
from app.core.database import get_db
from sqlalchemy.orm import Session

from app.src.customers.schemas import (
    IndividualCustomerResponse, IndividualCustomerCreate,
    BusinessCustomerResponse, BusinessCustomerCreate
)
from app.src.customers.services import (
    create_individual_customer as create_individual_customer_service,
    create_business_customer as create_business_customer_service
)
from app.src.customers.exceptions import CustomerAlreadyExistsError

router = APIRouter(prefix="/customers", tags=["customers"])

"""CREATE"""
@router.post("/individual", response_model=IndividualCustomerResponse, status_code=status.HTTP_201_CREATED)
def create_individual_customer(customer_data: IndividualCustomerCreate, db: Session = Depends(get_db)):
    try:
        customer = create_individual_customer_service(db, customer_data)
        return {
            "id": customer.id,
            "customer_type": customer.customer_type,
            "email": customer.email,
            "phone": customer.phone,
            "address": customer.address,
            "first_name": customer.individual.first_name,
            "last_name": customer.individual.last_name,
            "tax_code": customer.individual.tax_code
        }
    except CustomerAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )

@router.post("/business", response_model=BusinessCustomerResponse, status_code=status.HTTP_201_CREATED)
def create_business_customer(customer_data: BusinessCustomerCreate, db: Session = Depends(get_db)):
    try:
        customer = create_business_customer_service(db, customer_data)
        return {
            "id": customer.id,
            "customer_type": customer.customer_type,
            "email": customer.email,
            "phone": customer.phone,
            "address": customer.address,
            "business_name": customer.business.business_name,
            "vat_number": customer.business.vat_number,
            "pec": customer.business.pec,
            "sdi_code": customer.business.sdi_code
        }
    except CustomerAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )