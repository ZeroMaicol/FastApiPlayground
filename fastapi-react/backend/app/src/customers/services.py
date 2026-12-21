from sqlalchemy.orm import Session, selectinload
from app.src.customers.exceptions import (
    CustomerAlreadyExistsError, 
    CustomerTypeMismatchError,
    CustomerNotFoundError,
    AssignedUserNotFoundError,
    AssignmentNotAllowedError,
    WrongAssignmentError
)
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select

from app.src.customers.models import (
    Customer,
    IndividualCustomer,
    BusinessCustomer
)

from app.src.customers.schemas import (
    IndividualCustomerCreate,
    BusinessCustomerCreate,
    IndividualCustomerUpdate,
    BusinessCustomerUpdate
)

from app.src.users.services import get_user
from app.src.users.models import User

"""inizia con _ perché sarà usata internamente al modulo"""
def _check_existing_email(
        db: Session, 
        email: str,
        customer_id: int | None = None
) -> None:
    query = select(Customer).where(Customer.email == email)
    if customer_id is not None:
        query = query.where(Customer.id != customer_id)
    if db.scalars(query).first():
        raise CustomerAlreadyExistsError(
            "Esiste già un cliente con questa email"
        )

def _check_existing_tax_code(
        db: Session, 
        tax_code: str,
        customer_id: int | None = None
) -> None:
    query = select(IndividualCustomer).where(IndividualCustomer.tax_code == tax_code)
    if customer_id is not None:
        query = query.where(IndividualCustomer.customer_id != customer_id)
    if db.scalars(query).first():
        raise CustomerAlreadyExistsError(
            "Esiste già un cliente con questo codice fiscale"
        )

def _check_existing_vat_number(
        db: Session, 
        vat_number: str,
        customer_id: int | None = None
) -> None:
    query = select(BusinessCustomer).where(BusinessCustomer.vat_number == vat_number)
    if customer_id is not None:
        query = query.where(BusinessCustomer.customer_id != customer_id)
    if db.scalars(query).first():
        raise CustomerAlreadyExistsError(
            "Esiste già un cliente con questa partita iva"
        )

def create_individual_customer(
        db: Session, 
        customer_data: IndividualCustomerCreate,
        organization_id: int
) -> Customer:
    try:
        _check_existing_email(db, customer_data.email)
        _check_existing_tax_code(db, customer_data.tax_code)
        customer = Customer(
            customer_type="individual",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address,
            organization_id=organization_id
        )
        db.add(customer)
        db.flush()
        individual = IndividualCustomer(
            customer_id=customer.id,
            first_name=customer_data.first_name,
            last_name=customer_data.last_name,
            tax_code=customer_data.tax_code
        )
        db.add(individual)
        db.commit()
        db.refresh(customer)
        return customer
    except IntegrityError as error:
        db.rollback()
        raise CustomerAlreadyExistsError(
            "Email o codice fiscale già presenti"
        ) from error
    except Exception:
        db.rollback()
        raise


def create_business_customer(
        db: Session, 
        customer_data: BusinessCustomerCreate,
        organization_id: int
) -> Customer:
    try:
        _check_existing_email(db, customer_data.email)
        _check_existing_vat_number(db, customer_data.vat_number)
        customer = Customer(
            customer_type="business",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address,
            organization_id=organization_id
        )
        db.add(customer)
        db.flush()
        business = BusinessCustomer(
            customer_id=customer.id,
            business_name=customer_data.business_name,
            vat_number=customer_data.vat_number,
            pec=customer_data.pec,
            sdi_code=customer_data.sdi_code
        )
        db.add(business)
        db.commit()
        db.refresh(customer)
        return customer
    except IntegrityError as error:
        db.rollback()
        raise CustomerAlreadyExistsError(
            "Email o partita iva già presenti"
        ) from error
    except Exception:
        db.rollback()
        raise

def get_customers(
        db: Session,
        organization_id: int,
        user_id: int,
        user_role: str
) -> list[Customer]:
    query = select(Customer).where(
        Customer.organization_id == organization_id
    )
    if user_role == "employee":
        query = query.where(Customer.assigned_user_id == user_id)
    return db.scalars(
        query.options(
            selectinload(Customer.individual),
            selectinload(Customer.business),
            selectinload(Customer.assigned_user)
        )
    ).all()

def get_customer_by_user(
    db: Session,
    customer_id: int,
    organization_id: int,
    user_id: int,
    user_role: str
) -> Customer | None:
    query = select(Customer).where(Customer.id == customer_id, Customer.organization_id == organization_id)
    if user_role == "employee":
            query = query.where(Customer.assigned_user_id == user_id)
    customer = db.scalars(
        query.options(
            selectinload(Customer.individual),
            selectinload(Customer.business),
            selectinload(Customer.assigned_user)
        )
    ).first()
    return customer

def get_customer_by_id(
        db: Session,
        customer_id: int,
        organization_id: int
) -> Customer | None:
    customer = db.scalars(
        select(Customer).where(Customer.id == customer_id, Customer.organization_id == organization_id)
        .options(
            selectinload(Customer.individual),
            selectinload(Customer.business)
        )
    ).first()
    return customer

def update_customer(
        db: Session,
        customer_id: int,
        customer_data: IndividualCustomerUpdate | BusinessCustomerUpdate,
        organization_id: int,
        user_id: int,
        user_role: str
) -> Customer | None:
    try:
        customer = get_customer_by_id(db, customer_id, organization_id)
        if customer is None:
            return None
        if user_role == "employee" and customer.assigned_user_id != user_id:
            return None
        _check_existing_email(db, customer_data.email, customer_id)
        customer.email=customer_data.email
        customer.phone=customer_data.phone
        customer.address=customer_data.address
        if customer.customer_type == "individual":
            if isinstance(customer_data, IndividualCustomerUpdate):
                _check_existing_tax_code(db, customer_data.tax_code, customer_id)
                customer.individual.first_name=customer_data.first_name
                customer.individual.last_name=customer_data.last_name
                customer.individual.tax_code=customer_data.tax_code
            else:
                raise CustomerTypeMismatchError("Il tipo di dati non corrisponde alla tipologia del cliente")
        elif customer.customer_type == "business":
            if isinstance(customer_data, BusinessCustomerUpdate):
                _check_existing_vat_number(db, customer_data.vat_number, customer_id)
                customer.business.business_name=customer_data.business_name
                customer.business.vat_number=customer_data.vat_number
                customer.business.pec=customer_data.pec
                customer.business.sdi_code=customer_data.sdi_code
            else:
                raise CustomerTypeMismatchError("Il tipo di dati non corrisponde alla tipologia del cliente")
        else:
            raise ValueError("Tipologia di cliente non supportata")
        db.commit()
        db.refresh(customer)
    except IntegrityError as error:
        db.rollback()
        raise CustomerAlreadyExistsError(
            "Campi unici già presenti nel sistema"
        ) from error
    except Exception:
        db.rollback()
        raise
    return customer
    

def delete_customer(
        db: Session,
        customer_id: int,
        organization_id: int
) -> bool:
    try:
        customer = get_customer_by_id(db, customer_id, organization_id)
        if customer is None:
            return False
        db.delete(customer)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise


def assign_customer(
        db: Session,
        customer_id: int,
        organization_id: int,
        user_id: int | None,
        current_user_id: int
) -> Customer:
    try:
        current_user = db.scalars(select(User).where(User.id == current_user_id, User.organization_id == organization_id)).first()
        if current_user is None or current_user.role != "admin":
            raise AssignmentNotAllowedError("Non puoi eseguire questa operazione")
        customer = get_customer_by_id(db, customer_id, organization_id)
        if customer is None:
            raise CustomerNotFoundError("Non c'è questo cliente")
        if user_id is None:
            customer.assigned_user = None
        else:
            assign_to = db.scalars(select(User).where(User.id == user_id, User.organization_id == organization_id)).first()
            if assign_to is None:
                raise AssignedUserNotFoundError("Non c'è questo utente a cui assegnare il cliente")
            if assign_to.role not in ("admin", "employee"):
                raise AssignmentNotAllowedError("Non puoi eseguire questa operazione")
            if assign_to.role == "admin" and assign_to.id != current_user.id:
                raise AssignmentNotAllowedError("Non puoi eseguire questa operazione")
            customer.assigned_user = assign_to
        db.commit()
        db.refresh(customer)
        return customer
    except IntegrityError as error:
        db.rollback()
        raise WrongAssignmentError(
            "Non posso fare questa assegnazione"
        ) from error
    except (
        CustomerNotFoundError,
        AssignedUserNotFoundError,
        AssignmentNotAllowedError
    ):
        db.rollback()
        raise

