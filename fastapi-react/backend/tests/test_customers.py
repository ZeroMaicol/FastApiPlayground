
import pytest
from unittest.mock import patch

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from fastapi import status

from app.core.security import hash_password, verify_password

from app.src.organizations.models import Organization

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

from app.src.customers.services import (
    create_individual_customer,
    create_business_customer,
    update_customer,
    delete_customer,
    get_customer_by_id,
    assign_customer
)

from app.src.customers.exceptions import CustomerAlreadyExistsError, AssignmentNotAllowedError, AssignedUserNotFoundError

from app.src.users.models import User

ORGANIZATION_ID = 1


# -------------------------
# CREATE
# -------------------------

def test_create_individual_customer(db_session, data):
    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario.rossi@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    customer = create_individual_customer(
        db_session,
        customer_data,
        ORGANIZATION_ID
    )

    assert customer.id is not None
    assert customer.customer_type == "individual"
    assert customer.email == "mario.rossi@example.com"
    assert customer.organization_id == ORGANIZATION_ID

    individual = db_session.query(IndividualCustomer).filter_by(
        customer_id=customer.id
    ).first()

    assert individual is not None
    assert individual.first_name == "Mario"
    assert individual.last_name == "Rossi"
    assert individual.tax_code == "RSSMRA80A01H501U"


def test_create_business_customer(db_session, data):
    customer_data = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="info@acme.it",
        phone="3331234561",
        address="Via Roma 20"
    )

    customer = create_business_customer(
        db_session,
        customer_data,
        ORGANIZATION_ID
    )

    assert customer.id is not None
    assert customer.customer_type == "business"
    assert customer.organization_id == ORGANIZATION_ID

    business = db_session.query(BusinessCustomer).filter_by(
        customer_id=customer.id
    ).first()

    assert business is not None
    assert business.business_name == "Acme S.r.l."
    assert business.vat_number == "12345678901"
    assert business.pec == "acme@pec.it"
    assert business.sdi_code == "ABCDEFG"


# -------------------------
# DUPLICATE EMAIL
# -------------------------

def test_create_individual_with_existing_mail(db_session, data):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mail@dup.it"
    )

    second_customer = IndividualCustomerCreate(
        first_name="Luigi",
        last_name="Verdi",
        tax_code="VRDLGU85B12H501Z",
        email="mail@dup.it"
    )

    create_individual_customer(db_session, first_customer, ORGANIZATION_ID)

    with pytest.raises(CustomerAlreadyExistsError):
        create_individual_customer(db_session, second_customer, ORGANIZATION_ID)


def test_create_business_with_existing_mail(db_session, data):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        email="mail@dup.it"
    )

    second_customer = BusinessCustomerCreate(
        business_name="Another S.r.l.",
        vat_number="98765432109",
        email="mail@dup.it"
    )

    create_business_customer(db_session, first_customer, ORGANIZATION_ID)

    with pytest.raises(CustomerAlreadyExistsError):
        create_business_customer(db_session, second_customer, ORGANIZATION_ID)


def test_create_mixed_with_existing_mail(db_session, data):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        email="mail@dup.it"
    )

    second_customer = IndividualCustomerCreate(
        first_name="Luigi",
        last_name="Verdi",
        tax_code="VRDLGU85B12H501Z",
        email="mail@dup.it"
    )

    create_business_customer(db_session, first_customer, ORGANIZATION_ID)

    with pytest.raises(CustomerAlreadyExistsError):
        create_individual_customer(db_session, second_customer, ORGANIZATION_ID)


# -------------------------
# DUPLICATE VAT / TAX CODE
# -------------------------

def test_create_business_with_existing_vat(db_session, data):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="12345678901",
        email="first@acme.it"
    )

    second_customer = BusinessCustomerCreate(
        business_name="Another S.r.l.",
        vat_number="12345678901",
        email="second@acme.it"
    )

    create_business_customer(db_session, first_customer, ORGANIZATION_ID)

    with pytest.raises(CustomerAlreadyExistsError):
        create_business_customer(db_session, second_customer, ORGANIZATION_ID)


def test_create_individual_with_existing_tax(db_session, data):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="first@mail.it"
    )

    second_customer = IndividualCustomerCreate(
        first_name="Luigi",
        last_name="Verdi",
        tax_code="RSSMRA80A01H501U",
        email="second@mail.it"
    )

    create_individual_customer(db_session, first_customer, ORGANIZATION_ID)

    with pytest.raises(CustomerAlreadyExistsError):
        create_individual_customer(db_session, second_customer, ORGANIZATION_ID)


# -------------------------
# ROLLBACK
# -------------------------

def test_rollback_individual_customer_creation(db_session, data):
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
            create_individual_customer(
                db_session,
                customer_data,
                ORGANIZATION_ID
            )

    customer = db_session.query(Customer).filter_by(
        email="rollback@example.com"
    ).first()

    assert customer is None


def test_integrity_error_individual_customer_creation(db_session, data):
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
            create_individual_customer(
                db_session,
                customer_data,
                ORGANIZATION_ID
            )

    customer = db_session.query(Customer).filter_by(
        email="rollback@example.com"
    ).first()

    assert customer is None


# -------------------------
# UPDATE INDIVIDUAL
# -------------------------

def test_update_individual_with_same_mail(db_session, data):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="abc",
        email="update@mail.it"
    )

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        email="update@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="bcd"
    )

    customer = create_individual_customer(
        db_session, first_customer, ORGANIZATION_ID
    )

    customer = update_customer(
        db_session, customer.id, update_data, ORGANIZATION_ID, 1, "admin"
    )

    assert customer is not None
    assert customer.email == "update@mail.it"
    assert customer.individual.first_name == "Luigi"
    assert customer.individual.last_name == "Verdi"
    assert customer.individual.tax_code == "bcd"


def test_update_individual_with_existing_mail(db_session, data):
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

    create_individual_customer(db_session, first_customer, ORGANIZATION_ID)

    customer = create_individual_customer(
        db_session, second_customer, ORGANIZATION_ID
    )

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        email="first@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="bcd"
    )

    with pytest.raises(CustomerAlreadyExistsError):
        update_customer(
            db_session, customer.id, update_data, ORGANIZATION_ID, 1, "admin"
        )

    db_session.refresh(customer)

    assert customer.email == "second@mail.it"
    assert customer.individual.first_name == "Mario"


def test_update_individual_with_same_tax(db_session, data):
    first_customer = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="abc",
        email="update@mail.it"
    )

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        email="update@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="abc"
    )

    customer = create_individual_customer(
        db_session, first_customer, ORGANIZATION_ID
    )

    customer = update_customer(
        db_session, customer.id, update_data, ORGANIZATION_ID, 1, "admin"
    )

    assert customer is not None
    assert customer.individual.first_name == "Luigi"
    assert customer.individual.tax_code == "abc"


def test_update_individual_with_existing_tax(db_session, data):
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

    create_individual_customer(db_session, first_customer, ORGANIZATION_ID)

    customer = create_individual_customer(
        db_session, second_customer, ORGANIZATION_ID
    )

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        email="second@mail.it",
        phone="123123123",
        address="via a",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="first"
    )

    with pytest.raises(CustomerAlreadyExistsError):
        update_customer(
            db_session, customer.id, update_data, ORGANIZATION_ID, 1, "admin"
        )

    db_session.refresh(customer)

    assert customer.individual.tax_code == "second"
    assert customer.individual.first_name == "Mario"


# -------------------------
# UPDATE BUSINESS
# -------------------------

def test_update_business_with_same_vat(db_session, data):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        email="mail@test.it"
    )

    customer = create_business_customer(
        db_session, first_customer, ORGANIZATION_ID
    )

    update_data = BusinessCustomerUpdate(
        customer_type="business",
        business_name="CHANGE",
        vat_number="samevat",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@abc.it",
        phone="3331234561",
        address="Via Roma 20"
    )

    customer = update_customer(
        db_session, customer.id, update_data, ORGANIZATION_ID, 1, "admin"
    )

    assert customer is not None
    assert customer.business.vat_number == "samevat"
    assert customer.business.business_name == "CHANGE"


def test_update_business_with_existing_vat(db_session, data):
    first_customer = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        email="mail@test.it"
    )

    second_customer = BusinessCustomerCreate(
        business_name="TEST",
        vat_number="notsamevat",
        email="mail@abc.it"
    )

    create_business_customer(db_session, first_customer, ORGANIZATION_ID)

    customer = create_business_customer(
        db_session, second_customer, ORGANIZATION_ID
    )

    update_data = BusinessCustomerUpdate(
        customer_type="business",
        business_name="CHANGE",
        vat_number="samevat",
        pec="acme@pec.it",
        sdi_code="ABCDEFG",
        email="mail@abc.it",
        phone="3331234561",
        address="Via Roma 20"
    )

    with pytest.raises(CustomerAlreadyExistsError):
        update_customer(
            db_session, customer.id, update_data, ORGANIZATION_ID, 1, "admin"
        )

    db_session.refresh(customer)

    assert customer.business.vat_number == "notsamevat"
    assert customer.business.business_name == "TEST"


# -------------------------
# DELETE
# -------------------------

def test_delete_customer_business(db_session, data):
    customer_data = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        email="mail@test.it"
    )

    customer = create_business_customer(
        db_session, customer_data, ORGANIZATION_ID
    )

    check = delete_customer(
        db_session, customer.id, ORGANIZATION_ID
    )

    assert check is True

    assert get_customer_by_id(
        db_session, customer.id, ORGANIZATION_ID
    ) is None

    business = db_session.scalars(
        select(BusinessCustomer).where(
            BusinessCustomer.customer_id == customer.id
        )
    ).first()

    assert business is None


def test_delete_customer_non_existent(db_session, data):
    check = delete_customer(db_session, 123, ORGANIZATION_ID)

    assert check is False


def test_delete_customer_individual(db_session, data):
    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="first",
        email="first@mail.it"
    )

    customer = create_individual_customer(
        db_session, customer_data, ORGANIZATION_ID
    )

    check = delete_customer(
        db_session, customer.id, ORGANIZATION_ID
    )

    assert check is True

    assert get_customer_by_id(
        db_session, customer.id, ORGANIZATION_ID
    ) is None

    individual = db_session.scalars(
        select(IndividualCustomer).where(
            IndividualCustomer.customer_id == customer.id
        )
    ).first()

    assert individual is None


# -------------------------
# ROUTES
# -------------------------

def test_client_status(client):
    response = client.get("/health")

    assert response.status_code == status.HTTP_200_OK


def test_delete_customer_business_route(db_session, client):
    customer_data = BusinessCustomerCreate(
        business_name="Acme S.r.l.",
        vat_number="samevat",
        email="mail@test.it"
    )

    customer = create_business_customer(
        db_session, customer_data, ORGANIZATION_ID
    )

    response = client.delete(f"/customers/{customer.id}")

    assert response.status_code == status.HTTP_204_NO_CONTENT

    assert get_customer_by_id(
        db_session, customer.id, ORGANIZATION_ID
    ) is None


def test_delete_customer_business_route_non_existent(client):
    response = client.delete("/customers/1234")

    assert response.status_code == status.HTTP_404_NOT_FOUND


#ORGANIZATION TESTS
def test_organization_cannot_read_other_organization_customer(db_session, data):
    organization_2 = Organization(
        id=2,
        name="Other Organization"
    )
    db_session.add(organization_2)
    db_session.commit()

    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario@other.it"
    )

    customer = create_individual_customer(
        db_session,
        customer_data,
        organization_id=2
    )

    result = get_customer_by_id(
        db_session,
        customer.id,
        organization_id=1
    )

    assert result is None


def test_organization_cannot_update_other_organization_customer(db_session, data):
    organization_2 = Organization(
        id=2,
        name="Other Organization"
    )
    db_session.add(organization_2)
    db_session.commit()

    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario@other.it"
    )

    customer = create_individual_customer(
        db_session,
        customer_data,
        organization_id=2
    )

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        email="modified@other.it",
        phone="3331234567",
        address="Via Roma 10",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="VRDLGU85B12H501Z"
    )

    result = update_customer(
        db_session,
        customer.id,
        update_data,
        organization_id=1,
        user_id=1,
        user_role="admin"
    )

    assert result is None

    db_session.refresh(customer)
    assert customer.email == "mario@other.it"
    assert customer.individual.first_name == "Mario"


def test_organization_cannot_delete_other_organization_customer(db_session, data):
    organization_2 = Organization(
        id=2,
        name="Other Organization"
    )
    db_session.add(organization_2)
    db_session.commit()

    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario@other.it"
    )

    customer = create_individual_customer(
        db_session,
        customer_data,
        organization_id=2
    )

    result = delete_customer(
        db_session,
        customer.id,
        organization_id=1
    )

    assert result is False

    existing_customer = db_session.get(Customer, customer.id)
    assert existing_customer is not None
    assert existing_customer.organization_id == 2

#Test customers route

def test_create_individual_customer_route(client):
    response = client.post(
        "/customers/individual",
        json={
            "email": "mario@example.com",
            "phone": "123456789",
            "address": "Via Roma 1",
            "first_name": "Mario",
            "last_name": "Rossi",
            "tax_code": "RSSMRA80A01H501U"
        }
    )

    assert response.status_code == 201
    assert response.json()["email"] == "mario@example.com"
    assert response.json()["customer_type"] == "individual"

def test_get_customer_route(client):
    create_response = client.post(
        "/customers/individual",
        json={
            "email": "mario@example.com",
            "phone": "123456789",
            "address": "Via Roma 1",
            "first_name": "Mario",
            "last_name": "Rossi",
            "tax_code": "RSSMRA80A01H501U"
        }
    )

    customer_id = create_response.json()["id"]

    response = client.get(f"/customers/{customer_id}")

    assert response.status_code == 200
    assert response.json()["id"] == customer_id

def test_update_customer_route(client):
    create_response = client.post(
        "/customers/individual",
        json={
            "email": "mario@example.com",
            "phone": "123456789",
            "address": "Via Roma 1",
            "first_name": "Mario",
            "last_name": "Rossi",
            "tax_code": "RSSMRA80A01H501U"
        }
    )

    customer_id = create_response.json()["id"]

    response = client.put(
        f"/customers/{customer_id}",
        json={
            "customer_type": "individual",
            "email": "mario.rossi@example.com",
            "phone": "987654321",
            "address": "Via Milano 2",
            "first_name": "Mario",
            "last_name": "Rossi",
            "tax_code": "RSSMRA80A01H501U"
        }
    )

    assert response.status_code == 200
    assert response.json()["email"] == "mario.rossi@example.com"

    #Check against other organization

def test_cannot_read_customer_from_another_organization(client, db_session):
        organization_2 = Organization(id=2, name="Other Organization")
        db_session.add(organization_2)
        db_session.commit()

        customer = create_individual_customer(
            db_session,
            IndividualCustomerCreate(
                email="other@example.com",
                first_name="Mario",
                last_name="Rossi",
                tax_code="RSSMRA80A01H501U"
            ),
            organization_id=2
        )

        response = client.get(f"/customers/{customer.id}")

        assert response.status_code == 404

def test_cannot_update_customer_from_another_organization(client, db_session):
        organization_2 = Organization(id=2, name="Other Organization")
        db_session.add(organization_2)
        db_session.commit()

        customer = create_individual_customer(
            db_session,
            IndividualCustomerCreate(
                email="other@example.com",
                first_name="Mario",
                last_name="Rossi",
                tax_code="RSSMRA80A01H501U"
            ),
            organization_id=2
        )

        response = client.put(
            f"/customers/{customer.id}",
            json={
                "customer_type": "individual",
                "email": "modified@example.com",
                "phone": "123456789",
                "address": "Via Roma 1",
                "first_name": "Mario",
                "last_name": "Rossi",
                "tax_code": "RSSMRA80A01H501U"
            }
        )

        assert response.status_code == 404

        db_session.refresh(customer)
        assert customer.email == "other@example.com"

def test_cannot_delete_customer_from_another_organization(client, db_session):
        organization_2 = Organization(id=2, name="Other Organization")
        db_session.add(organization_2)
        db_session.commit()

        customer = create_individual_customer(
            db_session,
            IndividualCustomerCreate(
                email="other@example.com",
                first_name="Mario",
                last_name="Rossi",
                tax_code="RSSMRA80A01H501U"
            ),
            organization_id=2
        )

        response = client.delete(f"/customers/{customer.id}")

        assert response.status_code == 404

        existing_customer = db_session.get(Customer, customer.id)
        assert existing_customer is not None
        assert existing_customer.organization_id == 2

def test_employee_cannot_delete_customer(employee_client, db_session):
        customer = Customer(
            customer_type="individual",
            email="customer@example.com",
            organization_id=1
        )
        db_session.add(customer)
        db_session.commit()
        db_session.refresh(customer)

        response = employee_client.delete(f"/customers/{customer.id}")

        assert response.status_code == 403
        assert response.json()["detail"] == "Non hai i permessi necessari"

        # Verifichiamo che il cliente non sia stato eliminato
        assert db_session.get(Customer, customer.id) is not None

def test_admin_can_assign_customer_to_self(db_session, data):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, customer])
    db_session.commit()
    db_session.refresh(customer)

    result = assign_customer(
        db=db_session,
        customer_id=customer.id,
        organization_id=1,
        user_id=admin.id,
        current_user_id=admin.id
    )

    assert result is not None
    assert result.assigned_user_id == admin.id
    assert result.assigned_user.id == admin.id

def test_admin_can_assign_customer_to_employee(db_session, data):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, employee, customer])
    db_session.commit()
    db_session.refresh(customer)

    result = assign_customer(
        db=db_session,
        customer_id=customer.id,
        organization_id=1,
        user_id=employee.id,
        current_user_id=admin.id
    )

    assert result is not None
    assert result.assigned_user_id == employee.id
    assert result.assigned_user.id == employee.id

def test_admin_cannot_assign_customer_to_another_admin(db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    another_admin = User(
        id=2,
        email="anotheradmin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, another_admin, customer])
    db_session.commit()

    with pytest.raises(AssignmentNotAllowedError):
        assign_customer(
            db=db_session,
            customer_id=customer.id,
            organization_id=1,
            user_id=another_admin.id,
            current_user_id=admin.id
        )
    assert customer.assigned_user_id is None

def test_employee_cannot_assign_customer(db_session):
    employee = User(
        id=1,
        email="employee@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([employee, customer])
    db_session.commit()

    with pytest.raises(AssignmentNotAllowedError):
        assign_customer(
            db=db_session,
            customer_id=customer.id,
            organization_id=1,
            user_id=employee.id,
            current_user_id=employee.id
        )
    assert customer.assigned_user_id is None

def test_admin_cannot_assign_customer_to_user_from_another_organization(db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    other_organization = Organization(
        id=2,
        name="Another Organization"
    )

    other_employee = User(
        id=2,
        email="other@example.com",
        password_hash="hashed",
        organization_id=2,
        role="employee"
    )

    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, other_organization, other_employee, customer])
    db_session.commit()

    with pytest.raises(AssignedUserNotFoundError):
        assign_customer(
            db=db_session,
            customer_id=customer.id,
            organization_id=1,
            user_id=other_employee.id,
            current_user_id=admin.id
        )
    assert customer.assigned_user_id is None

def test_admin_can_unassign_customer(db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1,
        assigned_user_id=admin.id
    )

    db_session.add_all([admin, customer])
    db_session.commit()

    result = assign_customer(
        db=db_session,
        customer_id=customer.id,
        organization_id=1,
        user_id=None,
        current_user_id=admin.id
    )

    assert result is not None
    assert result.assigned_user_id is None
    assert result.assigned_user is None

def test_admin_can_assign_customer_to_self_route(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, customer])
    db_session.commit()

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )
    
    db_session.add_all([customer, individual])
    db_session.commit()

    response = client.patch(
        f"/customers/{customer.id}/assign",
        json={"user_id": admin.id}
    )

    assert response.status_code == 200
    assert response.json()["assigned_user_id"] == admin.id

def test_admin_can_assign_customer_to_employee_route(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )
    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, employee, customer])
    db_session.commit()

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )
    
    db_session.add_all([customer, individual])
    db_session.commit()
    

    response = client.patch(
        f"/customers/{customer.id}/assign",
        json={"user_id": employee.id}
    )

    assert response.status_code == 200
    assert response.json()["assigned_user_id"] == employee.id

def test_admin_can_unassign_customer(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1,
        assigned_user_id=admin.id
    )

    db_session.add_all([admin, customer])
    db_session.commit()

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([customer, individual])
    db_session.commit()

    response = client.patch(
        f"/customers/{customer.id}/assign",
        json={"user_id": None}
    )

    assert response.status_code == 200
    assert response.json()["assigned_user_id"] is None

def test_employee_cannot_assign_customer(client, db_session):
    employee = User(
        id=1,
        email="employee@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )
    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([employee, customer])
    db_session.commit()

    response = client.patch(
        f"/customers/{customer.id}/assign",
        json={"user_id": employee.id}
    )

    assert response.status_code == 403

def test_admin_cannot_assign_customer_to_another_admin(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    another_admin = User(
        id=2,
        email="anotheradmin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, another_admin, customer])
    db_session.commit()

    response = client.patch(
        f"/customers/{customer.id}/assign",
        json={"user_id": another_admin.id}
    )

    assert response.status_code == 403

def test_admin_cannot_assign_customer_to_user_from_another_organization(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    other_organization = Organization(
        id=2,
        name="Another Organization"
    )
    other_employee = User(
        id=2,
        email="other@example.com",
        password_hash="hashed",
        organization_id=2,
        role="employee"
    )
    customer = Customer(
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    db_session.add_all([admin, other_organization, other_employee, customer])
    db_session.commit()

    response = client.patch(
        f"/customers/{customer.id}/assign",
        json={"user_id": other_employee.id}
    )

    assert response.status_code == 404

def test_admin_cannot_assign_nonexistent_customer(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    db_session.add(admin)
    db_session.commit()

    response = client.patch(
        "/customers/999/assign",
        json={"user_id": admin.id}
    )

    assert response.status_code == 404

def test_admin_can_get_customer_with_assigned_user(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="test",
        organization_id=1,
        role="admin"
    )
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="customer@example.com",
        organization_id=1,
        assigned_user=employee
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([admin, employee, customer, individual])
    db_session.commit()

    response = client.get("/customers/1")

    assert response.status_code == 200
    data = response.json()

    assert data["assigned_user_id"] == 2
    assert data["assigned_user"]["id"] == 2
    assert data["assigned_user"]["email"] == "employee@example.com"
    assert data["assigned_user"]["role"] == "employee"
    assert "password_hash" not in data["assigned_user"]

def test_admin_can_get_customer_without_assigned_user(client, db_session):
    customer = Customer(
        id=1,
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([customer, individual])
    db_session.commit()

    response = client.get("/customers/1")

    assert response.status_code == 200
    data = response.json()

    assert data["assigned_user_id"] is None
    assert data["assigned_user"] is None

def test_employee_can_see_all_organization_customers(employee_client, db_session):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    other_employee = User(
        id=3,
        email="other@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    assigned_customer = Customer(
        id=1,
        customer_type="individual",
        email="assigned@example.com",
        organization_id=1,
        assigned_user=employee
    )

    other_customer = Customer(
        id=2,
        customer_type="individual",
        email="other@example.com",
        organization_id=1,
        assigned_user=other_employee
    )

    unassigned_customer = Customer(
        id=3,
        customer_type="individual",
        email="unassigned@example.com",
        organization_id=1
    )

    db_session.add_all([
        employee,
        other_employee,
        assigned_customer,
        other_customer,
        unassigned_customer
    ])

    db_session.add_all([
        IndividualCustomer(
            customer=assigned_customer,
            first_name="Mario",
            last_name="Rossi",
            tax_code="RSSMRA80A01H501U"
        ),
        IndividualCustomer(
            customer=other_customer,
            first_name="Luca",
            last_name="Bianchi",
            tax_code="BNCLCU80A01H501U"
        ),
        IndividualCustomer(
            customer=unassigned_customer,
            first_name="Anna",
            last_name="Verdi",
            tax_code="VRDNNA80A01H501U"
        )
    ])

    db_session.commit()

    response = employee_client.get("/customers/")

    assert response.status_code == 200
    data = response.json()

    assert len(data) == 3
    assert data[0]["email"] == "assigned@example.com"
    assert data[0]["assigned_user_id"] == 2

def test_admin_can_see_all_customers(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="test",
        organization_id=1,
        role="admin"
    )

    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    other_employee = User(
        id=3,
        email="other@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customers = [
        Customer(
            id=1,
            customer_type="individual",
            email="assigned@example.com",
            organization_id=1,
            assigned_user=employee
        ),
        Customer(
            id=2,
            customer_type="individual",
            email="other@example.com",
            organization_id=1,
            assigned_user=other_employee
        ),
        Customer(
            id=3,
            customer_type="individual",
            email="unassigned@example.com",
            organization_id=1
        )
    ]

    db_session.add_all([admin, employee, other_employee, *customers])

    for customer, first_name, last_name, tax_code in [
        (customers[0], "Mario", "Rossi", "RSSMRA80A01H501U"),
        (customers[1], "Luca", "Bianchi", "BNCLCU80A01H501U"),
        (customers[2], "Anna", "Verdi", "VRDNNA80A01H501U")
    ]:
        db_session.add(
            IndividualCustomer(
                customer=customer,
                first_name=first_name,
                last_name=last_name,
                tax_code=tax_code
            )
        )

    db_session.commit()

    response = client.get("/customers/")

    assert response.status_code == 200
    data = response.json()

    assert len(data) == 3
    assert {customer["email"] for customer in data} == {
        "assigned@example.com",
        "other@example.com",
        "unassigned@example.com"
    }

def test_employee_cannot_get_customer_assigned_to_another_employee(employee_client, db_session):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    other_employee = User(
        id=3,
        email="other@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="customer@example.com",
        organization_id=1,
        assigned_user=other_employee
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([employee, other_employee, customer, individual])
    db_session.commit()

    response = employee_client.get("/customers/1")

    assert response.status_code == 404
    assert response.json()["detail"] == "Cliente non trovato"

def test_employee_cannot_get_unassigned_customer(employee_client, db_session):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="customer@example.com",
        organization_id=1
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([employee, customer, individual])
    db_session.commit()

    response = employee_client.get("/customers/1")

    assert response.status_code == 404
    assert response.json()["detail"] == "Cliente non trovato"

def test_employee_can_update_assigned_customer(db_session, data):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=ORGANIZATION_ID,
        role="employee"
    )

    db_session.add(employee)
    db_session.commit()

    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    customer = create_individual_customer(
        db_session, customer_data, ORGANIZATION_ID
    )

    customer.assigned_user_id = employee.id
    db_session.commit()

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="RSSMRA80A01H501U",
        email="mario@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    updated_customer = update_customer(
        db_session,
        customer.id,
        update_data,
        ORGANIZATION_ID,
        user_id=employee.id,
        user_role="employee"
    )

    assert updated_customer is not None
    assert updated_customer.individual.first_name == "Luigi"
    assert updated_customer.individual.last_name == "Verdi"

def test_employee_cannot_update_customer_assigned_to_another_employee_service(db_session, data):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=ORGANIZATION_ID,
        role="employee"
    )

    other_employee = User(
        id=3,
        email="other@example.com",
        password_hash="test",
        organization_id=ORGANIZATION_ID,
        role="employee"
    )

    db_session.add_all([employee, other_employee])
    db_session.commit()

    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    customer = create_individual_customer(
        db_session, customer_data, ORGANIZATION_ID
    )

    customer.assigned_user_id = other_employee.id
    db_session.commit()

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="RSSMRA80A01H501U",
        email="mario@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    result = update_customer(
        db_session,
        customer.id,
        update_data,
        ORGANIZATION_ID,
        user_id=employee.id,
        user_role="employee"
    )

    assert result is None

    db_session.refresh(customer)
    assert customer.individual.first_name == "Mario"

def test_employee_cannot_update_unassigned_customer(db_session, data):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=ORGANIZATION_ID,
        role="employee"
    )

    db_session.add(employee)
    db_session.commit()

    customer_data = IndividualCustomerCreate(
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U",
        email="mario@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    customer = create_individual_customer(
        db_session, customer_data, ORGANIZATION_ID
    )

    update_data = IndividualCustomerUpdate(
        customer_type="individual",
        first_name="Luigi",
        last_name="Verdi",
        tax_code="RSSMRA80A01H501U",
        email="mario@example.com",
        phone="3331234567",
        address="Via Roma 10"
    )

    result = update_customer(
        db_session,
        customer.id,
        update_data,
        ORGANIZATION_ID,
        user_id=employee.id,
        user_role="employee"
    )

    assert result is None

    db_session.refresh(customer)
    assert customer.individual.first_name == "Mario"

def test_employee_cannot_update_customer_assigned_to_another_employee_route(employee_client, db_session):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    other_employee = User(
        id=3,
        email="other@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=1,
        assigned_user=other_employee
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([
        employee,
        other_employee,
        customer,
        individual
    ])
    db_session.commit()

    response = employee_client.put(
        "/customers/1",
        json={
            "customer_type": "individual",
            "first_name": "Luigi",
            "last_name": "Verdi",
            "tax_code": "RSSMRA80A01H501U",
            "email": "mario@example.com",
            "phone": "3331234567",
            "address": "Via Roma 10"
        }
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Cliente non trovato"

    db_session.refresh(customer)
    assert customer.individual.first_name == "Mario"

def test_employee_cannot_update_unassigned_customer_route(employee_client, db_session):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=1
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([employee, customer, individual])
    db_session.commit()

    response = employee_client.put(
        "/customers/1",
        json={
            "customer_type": "individual",
            "first_name": "Luigi",
            "last_name": "Verdi",
            "tax_code": "RSSMRA80A01H501U",
            "email": "mario@example.com",
            "phone": "3331234567",
            "address": "Via Roma 10"
        }
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Cliente non trovato"

    db_session.refresh(customer)
    assert customer.individual.first_name == "Mario"

def test_employee_can_update_assigned_customer_route(employee_client, db_session):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=1,
        assigned_user=employee
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([employee, customer, individual])
    db_session.commit()

    response = employee_client.put(
        "/customers/1",
        json={
            "customer_type": "individual",
            "first_name": "Luigi",
            "last_name": "Verdi",
            "tax_code": "RSSMRA80A01H501U",
            "email": "mario@example.com",
            "phone": "3331234567",
            "address": "Via Roma 10"
        }
    )

    assert response.status_code == 200
    assert response.json()["first_name"] == "Luigi"
    assert response.json()["last_name"] == "Verdi"

    db_session.refresh(customer)
    assert customer.individual.first_name == "Luigi"

def test_admin_can_update_customer_assigned_to_employee_route(client, db_session):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=1,
        assigned_user=employee
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([employee, customer, individual])
    db_session.commit()

    response = client.put(
        "/customers/1",
        json={
            "customer_type": "individual",
            "first_name": "Luigi",
            "last_name": "Verdi",
            "tax_code": "RSSMRA80A01H501U",
            "email": "mario@example.com",
            "phone": "3331234567",
            "address": "Via Roma 10"
        }
    )

    assert response.status_code == 200
    assert response.json()["first_name"] == "Luigi"
    assert response.json()["last_name"] == "Verdi"

    db_session.refresh(customer)
    assert customer.individual.first_name == "Luigi"

def test_admin_cannot_update_customer_from_another_organization_route(
    client, db_session
):
    other_organization = Organization(
        id=2,
        name="Other Organization"
    )
    db_session.add(other_organization)
    db_session.flush()

    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=2
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([customer, individual])
    db_session.commit()

    response = client.put(
        "/customers/1",
        json={
            "customer_type": "individual",
            "first_name": "Luigi",
            "last_name": "Verdi",
            "tax_code": "RSSMRA80A01H501U",
            "email": "mario@example.com",
            "phone": "3331234567",
            "address": "Via Roma 10"
        }
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Cliente non trovato"

    db_session.refresh(customer)
    assert customer.individual.first_name == "Mario"

def test_admin_cannot_update_nonexistent_customer_route(client):
    response = client.put("/customers/999", json={
        "customer_type": "individual",
        "first_name": "Luigi",
        "last_name": "Verdi",
        "tax_code": "RSSMRA80A01H501U",
        "email": "mario@example.com",
        "phone": "3331234567",
        "address": "Via Roma 10"
    })

    assert response.status_code == 404

def test_employee_cannot_update_customer_from_another_organization_route(
    employee_client, db_session
):
    other_organization = Organization(
        id=2,
        name="Other Organization"
    )
    db_session.add(other_organization)
    db_session.flush()

    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=2
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([employee, customer, individual])
    db_session.commit()

    response = employee_client.put("/customers/1", json={
        "customer_type": "individual",
        "first_name": "Luigi",
        "last_name": "Verdi",
        "tax_code": "RSSMRA80A01H501U",
        "email": "mario@example.com",
        "phone": "3331234567",
        "address": "Via Roma 10"
    })

    assert response.status_code == 404
    db_session.refresh(customer)
    assert customer.individual.first_name == "Mario"

def test_employee_cannot_update_nonexistent_customer_route(employee_client):
    response = employee_client.put("/customers/999", json={
        "customer_type": "individual",
        "first_name": "Luigi",
        "last_name": "Verdi",
        "tax_code": "RSSMRA80A01H501U",
        "email": "mario@example.com",
        "phone": "3331234567",
        "address": "Via Roma 10"
    })

    assert response.status_code == 404

def test_employee_can_update_assigned_business_customer_route(
    employee_client, db_session
):
    employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )

    customer = Customer(
        id=1,
        customer_type="business",
        email="azienda@example.com",
        organization_id=1,
        assigned_user=employee
    )

    business = BusinessCustomer(
        customer=customer,
        business_name="Acme S.r.l.",
        vat_number="12345678901"
    )

    db_session.add_all([employee, customer, business])
    db_session.commit()

    response = employee_client.put("/customers/1", json={
        "customer_type": "business",
        "business_name": "Acme Italia S.r.l.",
        "vat_number": "12345678901",
        "email": "azienda@example.com",
        "phone": "3331234567",
        "address": "Via Roma 10",
        "pec": "acme@pec.it",
        "sdi_code": "ABCDEFG"
    })

    assert response.status_code == 200
    assert response.json()["business_name"] == "Acme Italia S.r.l."

    db_session.refresh(customer)
    assert customer.business.business_name == "Acme Italia S.r.l."

def test_admin_can_update_unassigned_business_customer_route(client, db_session):
    customer = Customer(
        id=1,
        customer_type="business",
        email="azienda@example.com",
        organization_id=1
    )

    business = BusinessCustomer(
        customer=customer,
        business_name="Acme S.r.l.",
        vat_number="12345678901"
    )

    db_session.add_all([customer, business])
    db_session.commit()

    response = client.put("/customers/1", json={
        "customer_type": "business",
        "business_name": "Acme Italia S.r.l.",
        "vat_number": "12345678901",
        "email": "azienda@example.com",
        "phone": "3331234567",
        "address": "Via Roma 10",
        "pec": "acme@pec.it",
        "sdi_code": "ABCDEFG"
    })

    assert response.status_code == 200
    assert response.json()["business_name"] == "Acme Italia S.r.l."

def test_update_customer_with_existing_email_route(client, db_session):
    first = Customer(
        id=1,
        customer_type="individual",
        email="first@example.com",
        organization_id=1
    )
    first_individual = IndividualCustomer(
        customer=first,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    second = Customer(
        id=2,
        customer_type="individual",
        email="second@example.com",
        organization_id=1
    )
    second_individual = IndividualCustomer(
        customer=second,
        first_name="Luigi",
        last_name="Verdi",
        tax_code="VRDLGU80A01H501X"
    )

    db_session.add_all([first, first_individual, second, second_individual])
    db_session.commit()

    response = client.put("/customers/2", json={
        "customer_type": "individual",
        "first_name": "Luigi",
        "last_name": "Verdi",
        "tax_code": "VRDLGU80A01H501X",
        "email": "first@example.com",
        "phone": "3331234567",
        "address": "Via Roma 10"
    })

    assert response.status_code == 409

def test_admin_can_delete_business_customer_route(client, db_session):
    customer = Customer(
        id=1,
        customer_type="business",
        email="azienda@example.com",
        organization_id=1
    )

    business = BusinessCustomer(
        customer=customer,
        business_name="Acme S.r.l.",
        vat_number="12345678901"
    )

    db_session.add_all([customer, business])
    db_session.commit()

    response = client.delete("/customers/1")

    assert response.status_code == 204

    assert db_session.get(Customer, 1) is None
    assert db_session.get(BusinessCustomer, 1) is None

def test_admin_can_delete_individual_customer_route(client, db_session):
    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=1
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([customer, individual])
    db_session.commit()

    response = client.delete("/customers/1")

    assert response.status_code == 204

    assert db_session.get(Customer, 1) is None
    assert db_session.get(IndividualCustomer, 1) is None

def test_employee_cannot_delete_customer_route(employee_client, db_session):
    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=1
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([customer, individual])
    db_session.commit()

    response = employee_client.delete("/customers/1")

    assert response.status_code == 403
    assert db_session.get(Customer, 1) is not None

def test_admin_cannot_delete_customer_from_another_organization_route(client, db_session):
    other_organization = Organization(
        id=2,
        name="Altra organizzazione"
    )

    customer = Customer(
        id=1,
        customer_type="individual",
        email="mario@example.com",
        organization_id=2
    )

    individual = IndividualCustomer(
        customer=customer,
        first_name="Mario",
        last_name="Rossi",
        tax_code="RSSMRA80A01H501U"
    )

    db_session.add_all([other_organization, customer, individual])
    db_session.commit()

    response = client.delete("/customers/1")

    assert response.status_code == 404
    assert db_session.get(Customer, 1) is not None