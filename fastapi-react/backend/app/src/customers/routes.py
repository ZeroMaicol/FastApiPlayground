from app.src.customers import schemas
from fastapi import APIRouter, status, HTTPException, Depends
from app.core.database import get_db
from sqlalchemy.orm import Session
from app.src.customers.models import Customer as CustomerModel

router = APIRouter(prefix="/customers", tags=["customers"])

"""CREATE"""
@router.post("/", response_model=schemas.CustomerResponse, status_code=status.HTTP_201_CREATED)
def create_customer(customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    existing_customer = db.query(CustomerModel).filter(
        CustomerModel.email == customer.email
    ).first()
    if existing_customer:
        raise HTTPException(
            status_code=400,
            detail="Email is already registered"
        )
    new_customer = CustomerModel(**customer.model_dump())
    db.add(new_customer)
    db.commit()
    db.refresh(new_customer)
    return new_customer

"""GET ALL"""
@router.get("/", response_model=list[schemas.CustomerResponse])
def get_customers(db: Session = Depends(get_db)):
    return db.query(CustomerModel).all()

"""GET BY ID"""
@router.get("/{customer_id}", response_model=schemas.CustomerResponse)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(CustomerModel).filter(CustomerModel.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

"""UPDATE"""
@router.put("/{customer_id}", response_model=schemas.CustomerResponse)
def update_customer(customer_id: int, customer_data: schemas.CustomerUpdate, db: Session = Depends(get_db)):
    customer = db.query(CustomerModel).filter(CustomerModel.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    update_data = customer_data.model_dump()
    if "email" in update_data:
        existing = db.query(CustomerModel).filter(CustomerModel.email == update_data["email"], CustomerModel.id != customer_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
    for key, value in update_data.items():
        setattr(customer, key, value)
    db.commit()
    db.refresh(customer)
    return customer

"""PATCH"""
@router.patch("/{customer_id}", response_model=schemas.CustomerResponse)
def patch_customer(customer_id: int, customer_data: schemas.CustomerPartialUpdate, db: Session = Depends(get_db)):
    customer = db.query(CustomerModel).filter(CustomerModel.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    update_data = customer_data.model_dump(exclude_unset=True)
    if "email" in update_data:
        existing = db.query(CustomerModel).filter(CustomerModel.email == update_data["email"], CustomerModel.id != customer_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
    for key, value in update_data.items():
        setattr(customer, key, value)
    db.commit()
    db.refresh(customer)
    return customer

@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(CustomerModel).filter(CustomerModel.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    db.delete(customer)
    db.commit()