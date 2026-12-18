from sqlalchemy.orm import Session
from app.src.customers.exceptions import CustomerAlreadyExistsError
from sqlalchemy.exc import IntegrityError

from app.src.customers.models import (
    Customer,
    IndividualCustomer,
    BusinessCustomer
)

from app.src.customers.schemas import (
    IndividualCustomerCreate,
    BusinessCustomerCreate
)

"""inizia con _ perché sarà usata internamente al modulo"""
"""TODO: il database può rifiutare l'inserimento se due richieste arrivano insieme su cambi unici, da fixare in futuro"""
def _check_existing_email(
        db: Session, 
        email: str
) -> None:
    existing_customer = db.query(Customer).filter(
        Customer.email == email
    ).first()

    if existing_customer:
        raise CustomerAlreadyExistsError(
            "Esiste già un cliente con questa email"
        )

def _check_existing_tax_code(
        db: Session, 
        tax_code: str
) -> None:
    existing_customer = db.query(IndividualCustomer).filter(
        IndividualCustomer.tax_code == tax_code
    ).first()

    if existing_customer:
        raise CustomerAlreadyExistsError(
            "Esiste già un cliente con questo codice fiscale"
        )

def _check_existing_vat_number(
        db: Session, 
        vat_number: str
) -> None:
    existing_customer = db.query(BusinessCustomer).filter(
        BusinessCustomer.vat_number == vat_number
    ).first()

    if existing_customer:
        raise CustomerAlreadyExistsError(
            "Esiste già un cliente con questa partita iva"
        )



def create_individual_customer(
        db: Session, 
        customer_data: IndividualCustomerCreate
) -> Customer:
    try:
        _check_existing_email(db, customer_data.email)
        _check_existing_tax_code(db, customer_data.tax_code)
        customer = Customer(
            customer_type="individual",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address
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
        customer_data: BusinessCustomerCreate
) -> Customer:
    try:
        _check_existing_email(db, customer_data.email)
        _check_existing_vat_number(db, customer_data.vat_number)
        customer = Customer(
            customer_type="business",
            email=customer_data.email,
            phone=customer_data.phone,
            address=customer_data.address
        )
        db.add(customer)
        db.flush()
        business = BusinessCustomer(
            customer_id=customer.id,
            business_name = customer_data.business_name,
            vat_number = customer_data.vat_number,
            pec = customer_data.pec,
            sdi_code = customer_data.sdi_code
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