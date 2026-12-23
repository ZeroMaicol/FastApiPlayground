from fastapi import APIRouter, status, HTTPException, Depends
from app.core.database import get_db
from sqlalchemy.orm import Session
from typing import Annotated
from pydantic import Field

from app.src.customers.schemas import (
    IndividualCustomerResponse, IndividualCustomerCreate, IndividualCustomerUpdate,
    BusinessCustomerResponse, BusinessCustomerCreate, BusinessCustomerUpdate, CustomerAssign
)
from app.src.customers.services import (
    create_individual_customer as create_individual_customer_service,
    create_business_customer as create_business_customer_service,
    get_customers as get_customers_service,
    get_customer_by_id as get_customer_by_id_service,
    update_customer as update_customer_service,
    delete_customer as delete_customer_service,
    assign_customer as assign_customer_service,
    get_customer_by_user as get_customer_by_user_service
)

from app.src.customers.models import Customer
from app.src.users.models import User
from app.core.dependencies import get_current_admin, get_current_user

from app.src.customers.exceptions import (
    CustomerAlreadyExistsError,
    CustomerTypeMismatchError,
    CustomerNotFoundError,
    AssignedUserNotFoundError,
    AssignmentNotAllowedError,
    WrongAssignmentError
)

router = APIRouter(prefix="/customers", tags=["customers"])

def _customer_to_response(customer_data: Customer) -> IndividualCustomerResponse | BusinessCustomerResponse:
    if customer_data.customer_type == "individual":
        return IndividualCustomerResponse(
            id=customer_data.id,
            customer_type="individual",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address,
            first_name=customer_data.individual.first_name,
            last_name=customer_data.individual.last_name,
            tax_code=customer_data.individual.tax_code,
            assigned_user_id=customer_data.assigned_user_id,
            assigned_user=customer_data.assigned_user
        )
    if customer_data.customer_type == "business":
        return BusinessCustomerResponse(
            id=customer_data.id,
            customer_type="business",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address,
            business_name=customer_data.business.business_name,
            vat_number=customer_data.business.vat_number,
            pec=customer_data.business.pec,
            sdi_code=customer_data.business.sdi_code,
            assigned_user_id=customer_data.assigned_user_id,
            assigned_user=customer_data.assigned_user
        )
    raise ValueError("Tipologia di cliente non supportata")

"""CREATE"""
@router.post("/individual", response_model=IndividualCustomerResponse, status_code=status.HTTP_201_CREATED)
def create_individual_customer(customer_data: IndividualCustomerCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        customer = create_individual_customer_service(db, customer_data, current_user.organization_id)
        return _customer_to_response(customer)
    except CustomerAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )

@router.post("/business", response_model=BusinessCustomerResponse, status_code=status.HTTP_201_CREATED)
def create_business_customer(customer_data: BusinessCustomerCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        customer = create_business_customer_service(db, customer_data, current_user.organization_id)
        return _customer_to_response(customer)
    except CustomerAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )

"""READ"""
@router.get("/", response_model=list[IndividualCustomerResponse | BusinessCustomerResponse])
def get_customers(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    customer_list = get_customers_service(db, current_user.organization_id, current_user.id, current_user.role)
    return [_customer_to_response(customer) for customer in customer_list]

@router.get("/{customer_id}", response_model=IndividualCustomerResponse | BusinessCustomerResponse)
def get_customer_by_id(customer_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    customer = get_customer_by_user_service(db, customer_id, current_user.organization_id, current_user.id, current_user.role)
    if customer is None:
        raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cliente non trovato"
        )
    return _customer_to_response(customer)

"""UPDATE"""
@router.put("/{customer_id}", response_model=IndividualCustomerResponse | BusinessCustomerResponse)
def update_customer(
    customer_id: int, 
    customer_data: Annotated[
        IndividualCustomerUpdate | BusinessCustomerUpdate,
        Field(discriminator="customer_type")
    ],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        customer = update_customer_service(db, customer_id, customer_data, current_user.organization_id, current_user.id, current_user.role)
        if customer:
            return _customer_to_response(customer)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cliente non trovato"
        )
    except CustomerAlreadyExistsError as exist_error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exist_error)
        )
    except CustomerTypeMismatchError as type_error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(type_error)
        )

@router.patch("/{customer_id}/assign", response_model=IndividualCustomerResponse | BusinessCustomerResponse)
def assign_customer(
    customer_id: int,
    assignment: CustomerAssign,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        customer = assign_customer_service(db, customer_id, current_user.organization_id, assignment.user_id, current_user.id)
        return _customer_to_response(customer)
    except CustomerNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error)
        )
    except AssignmentNotAllowedError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error)
        )
    except AssignedUserNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error)
        )
    except WrongAssignmentError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )



"""DELETE"""

@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer(customer_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    check = delete_customer_service(db, customer_id, current_user.organization_id)
    if check:
        return
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Cliente non trovato"
    )






