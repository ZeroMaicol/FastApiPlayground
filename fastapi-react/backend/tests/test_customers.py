from app.src.customers.models import IndividualCustomer, BusinessCustomer
from app.src.customers.schemas import IndividualCustomerCreate, BusinessCustomerCreate
from app.src.customers.services import create_individual_customer, create_business_customer


def test_create_individual_customer(db_session): #db_session è una fixture che prende da conftest
    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario.rossi@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    customer = create_individual_customer(db_session, customer_data)

    # Verifichiamo i dati nella tabella customers
    assert customer.id is not None
    assert customer.customer_type == "individual"
    assert customer.email == "mario.rossi@example.com"

    # Verifichiamo i dati nella tabella individual_customers
    individual = db_session.query(IndividualCustomer).filter_by(
        customer_id=customer.id
    ).first()

    assert individual is not None
    assert individual.first_name == "Mario"
    assert individual.last_name == "Rossi"
    assert individual.tax_code == "RSSMRA80A01H501U"

def test_create_business_customer(db_session):
    customer_data = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="info@acme.it",
        phone="3331234561",
        address="Via Roma 20"
    )

    customer = create_business_customer(db_session, customer_data)

    # Verifichiamo i dati nella tabella customers
    assert customer.id is not None
    assert customer.customer_type == "business"
    assert customer.email == "info@acme.it"

    business = db_session.query(BusinessCustomer).filter_by(
        customer_id=customer.id
    ).first()

    assert business is not None
    assert business.business_name == "Acme S.r.l."
    assert business.vat_number == "12345678901"
    assert business.pec == "acme@pec.it"
    assert business.sdi_code == "ABCDEFG"