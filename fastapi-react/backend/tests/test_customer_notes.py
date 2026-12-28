
import pytest

from app.src.users.models import User
from app.src.customers.models import Customer
from app.src.customer_notes.models import CustomerNote
from app.src.customer_notes.schemas import (
    CustomerNoteCreate,
    CustomerNoteUpdate,
)
from app.src.customer_notes.services import (
    create_customer_note,
    get_customer_notes,
    update_customer_note,
    delete_customer_note,
)
from app.src.customer_notes.exceptions import (
    CustomerNoteCreationNotAllowedError,
    CustomerNoteNotFoundError,
    CustomerNoteNotAllowedError,
)

from app.src.organizations.models import Organization

ORGANIZATION_ID = 1


def create_test_user(db_session, email, role):
    user = User(
        email=email,
        password_hash="hashed",
        organization_id=ORGANIZATION_ID,
        role=role,
    )
    db_session.add(user)
    db_session.flush()
    return user

def create_test_organization(db_session):
    organization = Organization(name="Another Organization")
    db_session.add(organization)
    db_session.flush()
    return organization

def create_test_customer(db_session, assigned_user=None, organization_id=1):
    customer = Customer(
        customer_type="individual",
        email=f"customer{db_session.query(Customer).count()}@example.com",
        organization_id=organization_id,
        assigned_user=assigned_user
    )
    db_session.add(customer)
    db_session.flush()
    return customer


def create_test_note(db_session, customer, user):
    note = CustomerNote(
        content="Nota di prova",
        customer_id=customer.id,
        user_id=user.id,
    )
    db_session.add(note)
    db_session.commit()
    db_session.refresh(note)
    return note


# -------------------------
# CREATE
# -------------------------

def test_admin_can_create_note(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    customer = create_test_customer(db_session)
    note_data = CustomerNoteCreate(content="Primo contatto")

    note = create_customer_note(
        db_session,
        customer.id,
        note_data,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert note.id is not None
    assert note.content == "Primo contatto"
    assert note.customer_id == customer.id
    assert note.user_id == admin.id


def test_employee_can_create_note_for_assigned_customer(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note_data = CustomerNoteCreate(content="Contatto effettuato")

    note = create_customer_note(
        db_session,
        customer.id,
        note_data,
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert note.id is not None
    assert note.user_id == employee.id


def test_employee_cannot_create_note_for_unassigned_customer(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    customer = create_test_customer(db_session)
    note_data = CustomerNoteCreate(content="Nota non autorizzata")

    with pytest.raises(CustomerNoteCreationNotAllowedError):
        create_customer_note(
            db_session,
            customer.id,
            note_data,
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )

    assert db_session.query(CustomerNote).count() == 0


def test_cannot_create_note_for_customer_from_another_organization(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    other_organization = create_test_organization(db_session)
    customer = create_test_customer(db_session, organization_id=other_organization.id)

    with pytest.raises(CustomerNoteNotFoundError):
        create_customer_note(
            db_session,
            customer.id,
            CustomerNoteCreate(content="Nota"),
            ORGANIZATION_ID,
            admin.id,
            admin.role,
        )


# -------------------------
# GET
# -------------------------

def test_get_customer_notes(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    customer = create_test_customer(db_session)

    create_test_note(db_session, customer, admin)
    create_test_note(db_session, customer, admin)

    notes = get_customer_notes(
        db_session,
        customer.id,
        ORGANIZATION_ID,
    )

    assert len(notes) == 2
    assert all(note.customer_id == customer.id for note in notes)


def test_get_notes_from_other_organization(db_session, data):
    other_organization = create_test_organization(db_session)
    customer = create_test_customer(db_session, organization_id=other_organization.id)
    with pytest.raises(CustomerNoteNotFoundError):
        get_customer_notes(
            db_session,
            customer.id,
            ORGANIZATION_ID,
        )


# -------------------------
# UPDATE
# -------------------------

def test_admin_can_update_any_note(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, employee)

    updated_note = update_customer_note(
        db_session,
        customer.id,
        note.id,
        CustomerNoteUpdate(content="Nota modificata dall'admin"),
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert updated_note.content == "Nota modificata dall'admin"


def test_employee_can_update_own_note_if_still_assigned(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, employee)

    updated_note = update_customer_note(
        db_session,
        customer.id,
        note.id,
        CustomerNoteUpdate(content="Nota aggiornata"),
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert updated_note.content == "Nota aggiornata"


def test_employee_cannot_update_another_users_note(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, other_employee)

    with pytest.raises(CustomerNoteNotAllowedError):
        update_customer_note(
            db_session,
            customer.id,
            note.id,
            CustomerNoteUpdate(content="Modifica non autorizzata"),
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )


def test_employee_cannot_update_own_note_after_reassignment(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, employee)

    customer.assigned_user_id = other_employee.id
    db_session.commit()

    with pytest.raises(CustomerNoteNotAllowedError):
        update_customer_note(
            db_session,
            customer.id,
            note.id,
            CustomerNoteUpdate(content="Modifica non autorizzata"),
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )


def test_cannot_update_note_using_wrong_customer_id(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    customer = create_test_customer(db_session)
    other_customer = create_test_customer(db_session)
    note = create_test_note(db_session, customer, admin)

    with pytest.raises(CustomerNoteNotFoundError):
        update_customer_note(
            db_session,
            other_customer.id,
            note.id,
            CustomerNoteUpdate(content="Modifica"),
            ORGANIZATION_ID,
            admin.id,
            admin.role,
        )


# -------------------------
# DELETE
# -------------------------

def test_admin_can_delete_any_note(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, employee)

    delete_customer_note(
        db_session,
        customer.id,
        note.id,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert db_session.get(CustomerNote, note.id) is None


def test_employee_can_delete_own_note_if_still_assigned(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, employee)

    delete_customer_note(
        db_session,
        customer.id,
        note.id,
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert db_session.get(CustomerNote, note.id) is None


def test_employee_cannot_delete_another_users_note(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, other_employee)

    with pytest.raises(CustomerNoteNotAllowedError):
        delete_customer_note(
            db_session,
            customer.id,
            note.id,
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )

    assert db_session.get(CustomerNote, note.id) is not None


def test_employee_cannot_delete_own_note_after_reassignment(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    customer = create_test_customer(db_session, assigned_user=employee)
    note = create_test_note(db_session, customer, employee)

    customer.assigned_user_id = other_employee.id
    db_session.commit()

    with pytest.raises(CustomerNoteNotAllowedError):
        delete_customer_note(
            db_session,
            customer.id,
            note.id,
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )

    assert db_session.get(CustomerNote, note.id) is not None


def test_cannot_delete_note_using_wrong_customer_id(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    customer = create_test_customer(db_session)
    other_customer = create_test_customer(db_session)
    note = create_test_note(db_session, customer, admin)

    with pytest.raises(CustomerNoteNotFoundError):
        delete_customer_note(
            db_session,
            other_customer.id,
            note.id,
            ORGANIZATION_ID,
            admin.id,
            admin.role,
        )

    assert db_session.get(CustomerNote, note.id) is not None


def test_deleting_customer_deletes_its_notes(db_session, data):
    user = create_test_user(db_session, "cascade@example.com", "admin")
    customer = create_test_customer(db_session)
    note = create_test_note(db_session, customer, user)

    note_id = note.id

    db_session.delete(customer)
    db_session.commit()

    assert db_session.get(CustomerNote, note_id) is None


def test_deleting_user_keeps_notes_with_null_user_id(db_session, data):
    user = create_test_user(db_session, "setnull@example.com", "admin")
    customer = create_test_customer(db_session)
    note = create_test_note(db_session, customer, user)

    note_id = note.id

    db_session.delete(user)
    db_session.commit()

    saved_note = db_session.get(CustomerNote, note_id)

    assert saved_note is not None
    assert saved_note.user_id is None

