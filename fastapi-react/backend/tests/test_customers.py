import pytest
from unittest.mock import patch
from sqlalchemy.exc import IntegrityError

from app.src.customers.models import IndividualCustomer, BusinessCustomer, Customer
from app.src.customers.schemas import IndividualCustomerCreate, BusinessCustomerCreate
from app.src.customers.services import create_individual_customer, create_business_customer
from app.src.customers.exceptions import CustomerAlreadyExistsError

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

def test_create_individual_with_existing_mail(db_session):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mail@dup.it"
    )
    customer_existing_mail = IndividualCustomerCreate(
        first_name="Luigi",
        last_name="Verdi",
        tax_code="VRDLGU85B12H501Z",
        email="mail@dup.it"
    )

    create_individual_customer(db_session, first_customer)

    with pytest.raises(CustomerAlreadyExistsError):
        create_business_customer(db_session, customer_existing_mail)

def test_create_business_with_existing_mail(db_session):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@dup.it",
        phone="3331234561",
        address="Via Roma 20"
    )
    customer_existing_mail = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@dup.it",
        phone="3331234561",
        address="Via Roma 20"
    )

    create_business_customer(db_session, first_customer)

    with pytest.raises(CustomerAlreadyExistsError):
        create_business_customer(db_session, customer_existing_mail)

def test_create_mixed_with_existing_mail(db_session):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@dup.it",
        phone="3331234561",
        address="Via Roma 20"
    )
    customer_existing_mail = IndividualCustomerCreate(
            first_name="Luigi",
            last_name="Verdi",
            tax_code="VRDLGU85B12H501Z",
            email="mail@dup.it"
        )
    
    create_business_customer(db_session, first_customer)

    with pytest.raises(CustomerAlreadyExistsError):
        create_individual_customer(db_session, customer_existing_mail)

def test_rollback_individual_customer_creation(db_session):
    test_error = "Errore di test"

    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="AAAMRA80A01A501U",
        email="rollback@example.com"
    )

    original_add = db_session.add

    def add_with_error(instance):
        if isinstance(instance, IndividualCustomer):
            raise Exception(test_error)
        original_add(instance)

    with patch.object(db_session, "add", side_effect=add_with_error):
        with pytest.raises(Exception, match=test_error):
            create_individual_customer(db_session, customer_data)

    customer = db_session.query(Customer).filter_by(
        email="rollback@example.com"
    ).first()

    assert customer is None

def test_create_business_with_existing_vat(db_session):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@test.it",
        phone="3331234561",
        address="Via Roma 20"
    )
    customer_existing_vat = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@abc.it",
        phone="3331234561",
        address="Via Roma 20"
    )

    create_business_customer(db_session, first_customer)

    with pytest.raises(CustomerAlreadyExistsError):
        create_business_customer(db_session, customer_existing_vat)

def test_create_individual_with_existing_tax(db_session):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mail@dup.it"
    )
    customer_existing_tax = IndividualCustomerCreate(
        first_name="Luigi",
        last_name="Verdi",
        tax_code="RSSMRA80A01H501U",
        email="mail@avc.it"
    )

    create_individual_customer(db_session, first_customer)

    with pytest.raises(CustomerAlreadyExistsError):
        create_individual_customer(db_session, customer_existing_tax)

def test_integrity_error_individual_customer_creation(db_session):
    test_error = "Email o codice fiscale già presenti"
    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="AAAMRA80A01A501U",
        email="rollback@example.com"
    )
    def commit_with_error():
        raise IntegrityError("INSERT", {}, Exception(test_error))
    
    with patch.object(db_session, "commit", side_effect=commit_with_error):
        with pytest.raises(CustomerAlreadyExistsError, match=test_error):
            create_individual_customer(db_session, customer_data)
    
    customer = db_session.query(Customer).filter_by(
        email="rollback@example.com"
    ).first()
    
    assert customer is None