import pytest
from unittest.mock import patch
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.src.customers.models import IndividualCustomer, BusinessCustomer, Customer
from app.src.customers.schemas import IndividualCustomerCreate, BusinessCustomerCreate, IndividualCustomerUpdate, BusinessCustomerUpdate
from app.src.customers.services import create_individual_customer, create_business_customer, update_customer, delete_customer, get_customer_by_id
from app.src.customers.exceptions import CustomerAlreadyExistsError
from app.src.customers.routes import delete_customer as delete_customer_route

from fastapi import status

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

def test_delete_customer(db_session):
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

def test_update_individual_with_same_mail(db_session):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="abc",
        email="update@mail.it"
    )
    customer_existing_mail = IndividualCustomerUpdate(
        email="update@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="bcd"
    )
    customer = create_individual_customer(db_session, first_customer)
    customer = update_customer(db_session, customer.id, customer_existing_mail)
    assert customer is not None
    assert customer.email == "update@mail.it"
    assert customer.individual.first_name == "Luigi"
    assert customer.individual.last_name == "Verdi"
    assert customer.individual.tax_code == "bcd"

def test_update_individual_with_existing_mail(db_session):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="abcdc",
        email="first@mail.it"
    )
    second_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="1234",
        email="second@mail.it"
    )
    create_individual_customer(db_session, first_customer)
    customer = create_individual_customer(db_session, second_customer)
    customer_existing_mail = IndividualCustomerUpdate(
        email="first@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="bcd"
    )
    with pytest.raises(CustomerAlreadyExistsError):
            update_customer(db_session, customer.id, customer_existing_mail)
    db_session.refresh(customer)
    assert customer.email == "second@mail.it"
    assert customer.individual.first_name == "Mario"

def test_update_individual_with_same_tax(db_session):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="abc",
        email="update@mail.it"
    )
    customer_existing_tax = IndividualCustomerUpdate(
        email="update@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="abc"
    )
    customer = create_individual_customer(db_session, first_customer)
    customer = update_customer(db_session, customer.id, customer_existing_tax)
    assert customer is not None
    assert customer.email == "update@mail.it"
    assert customer.individual.first_name == "Luigi"
    assert customer.individual.last_name == "Verdi"
    assert customer.individual.tax_code == "abc"

def test_update_individual_with_existing_tax(db_session):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="first",
        email="first@mail.it"
    )
    second_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="second",
        email="second@mail.it"
    )
    create_individual_customer(db_session, first_customer)
    customer = create_individual_customer(db_session, second_customer)
    customer_existing_tax = IndividualCustomerUpdate(
        email="second@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="first"
    )
    with pytest.raises(CustomerAlreadyExistsError):
            update_customer(db_session, customer.id, customer_existing_tax)
    db_session.refresh(customer)
    assert customer.individual.tax_code == "second"
    assert customer.individual.first_name == "Mario"

def test_update_business_with_same_vat(db_session):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@test.iq",
        phone="3331234561",
        address="Via Roma 20"
    )
    customer = create_business_customer(db_session, first_customer)
    customer_existing_vat = BusinessCustomerUpdate(
            business_name="CHANGE",
            vat_number="samevat",
            pec="acme@pec.it",
            sdi_code="ABCDEFG",
            email="mail@abc.iz",
            phone="3331234561",
            address="Via Roma 20"
        )
    customer_existing_vat = update_customer(db_session, customer.id, customer_existing_vat)
    assert customer_existing_vat is not None
    assert customer_existing_vat.business.vat_number == "samevat"
    assert customer_existing_vat.business.business_name == "CHANGE"

def test_update_business_with_existing_vat(db_session):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@test.iq",
        phone="3331234561",
        address="Via Roma 20"
    )
    second_customer = BusinessCustomerCreate(
        business_name="TEST",
        vat_number="notsamevat",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@abc.iz",
        phone="3331234561",
        address="Via Roma 20"
    )
    create_business_customer(db_session, first_customer)
    customer = create_business_customer(db_session, second_customer)
    customer_existing_vat = BusinessCustomerUpdate(
            business_name="CHANGE",
            vat_number="samevat",
            pec="acme@pec.it",
            sdi_code="ABCDEFG",
            email="mail@abc.iz",
            phone="3331234561",
            address="Via Roma 20"
        )
    with pytest.raises(CustomerAlreadyExistsError):
            update_customer(db_session, customer.id, customer_existing_vat)
    db_session.refresh(customer)
    assert customer.business.vat_number == "notsamevat"
    assert customer.business.business_name == "TEST"

def test_delete_customer_business(db_session):
    customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@test.iq",
        phone="3331234561",
        address="Via Roma 20"
    )
    customer = create_business_customer(db_session, customer)
    check = delete_customer(db_session, customer.id)
    assert check
    assert get_customer_by_id(db_session, customer.id) is None
    business = db_session.scalars(
        select(BusinessCustomer).where(BusinessCustomer.customer_id == customer.id)
    ).first()
    assert business is None

def test_delete_customer_non_existent(db_session):
    check = delete_customer(db_session, 123)
    assert check is False

def test_delete_customer_individual(db_session):
    customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="first",
        email="first@mail.it"
    )
    customer = create_individual_customer(db_session, customer)
    check = delete_customer(db_session, customer.id)
    assert check
    assert get_customer_by_id(db_session, customer.id) is None
    individual = db_session.scalars(
        select(IndividualCustomer).where(IndividualCustomer.customer_id == customer.id)
    ).first()
    assert individual is None

def test_client_status(client):
        response = client.get("/health")
        assert response.status_code == 200

def test_delete_customer_business_route(db_session, client):
    customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@test.iq",
        phone="3331234561",
        address="Via Roma 20"
    )
    customer = create_business_customer(db_session, customer)
    state = client.delete(f"/customers/{customer.id}")
    assert state.status_code == status.HTTP_204_NO_CONTENT
    assert get_customer_by_id(db_session, customer.id) is None

def test_delete_customer_business_route_non_existent(db_session, client):
    state = client.delete(f"/customers/{1234}")
    assert state.status_code == status.HTTP_404_NOT_FOUND