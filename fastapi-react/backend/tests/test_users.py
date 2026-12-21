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
    get_customer_by_id
)

from app.src.customers.exceptions import CustomerAlreadyExistsError

from app.src.users.models import User

from app.core.dependencies import get_current_user

ORGANIZATION_ID = 1

#EMPLOYEES

def test_admin_can_create_employee(client, db_session):
    response = client.post(
        "/users/employees",
        json={
            "email": "employee@example.com",
            "password": "password123"
        }
    )

    assert response.status_code == 201

    data = response.json()
    assert data["email"] == "employee@example.com"
    assert data["organization_id"] == 1
    assert data["role"] == "employee"

    user = db_session.query(User).filter_by(
        email="employee@example.com"
    ).first()

    assert user is not None
    assert user.password_hash != "password123"

def test_employee_cannot_create_employee(employee_client, db_session):
    response = employee_client.post(
        "/users/employees",
        json={
            "email": "another@example.com",
            "password": "password123"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Non hai i permessi necessari"

    user = db_session.query(User).filter_by(
        email="another@example.com"
    ).first()

    assert user is None

def test_create_employee_with_existing_email(client, db_session):
    existing_user = User(
        email="existing@example.com",
        password_hash="hashed_password",
        organization_id=1,
        role="employee"
    )

    db_session.add(existing_user)
    db_session.commit()

    response = client.post(
        "/users/employees",
        json={
            "email": "existing@example.com",
            "password": "password123"
        }
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Esiste già un utente con questa email"

    #TEST GET USERS
def test_admin_can_get_users(client, db_session):
        user1 = User(
            email="employee1@example.com",
            password_hash="hashed",
            organization_id=1,
            role="employee"
        )
        user2 = User(
            email="employee2@example.com",
            password_hash="hashed",
            organization_id=1,
            role="employee"
        )
        other_user = User(
            email="other@example.com",
            password_hash="hashed",
            organization_id=2,
            role="admin"
        )

        db_session.add_all([user1, user2, other_user])
        db_session.commit()

        response = client.get("/users/")

        assert response.status_code == 200

        users = response.json()

        assert len(users) == 2
        assert all(user["organization_id"] == 1 for user in users)
        assert all("password_hash" not in user for user in users)

    #EMPLOYEE UPDATE
def test_admin_can_update_employee(client, db_session):
    employee = User(
        email="employee@example.com",
        password_hash=hash_password("oldpassword"),
        organization_id=1,
        role="employee"
    )
    db_session.add(employee)
    db_session.commit()
    db_session.refresh(employee)

    response = client.patch(
        f"/users/{employee.id}",
        json={
            "email": "newemployee@example.com",
            "password": "newpassword"
        }
    )

    assert response.status_code == 200

    data = response.json()
    assert data["email"] == "newemployee@example.com"
    assert data["role"] == "employee"

    db_session.refresh(employee)

    assert employee.email == "newemployee@example.com"
    assert verify_password("newpassword", employee.password_hash)

def test_employee_cannot_update_user(employee_client, db_session):
        user = User(
            email="target@example.com",
            password_hash=hash_password("password123"),
            organization_id=1,
            role="employee"
        )
        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)

        response = employee_client.patch(
            f"/users/{user.id}",
            json={"email": "modified@example.com"}
        )

        assert response.status_code == 403

        db_session.refresh(user)
        assert user.email == "target@example.com"

def test_admin_cannot_update_user_from_another_organization(
    client, db_session
):
    organization = Organization(name="Another Organization")
    db_session.add(organization)
    db_session.commit()
    db_session.refresh(organization)

    user = User(
        email="other@example.com",
        password_hash=hash_password("password123"),
        organization_id=organization.id,
        role="employee"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    response = client.patch(
        f"/users/{user.id}",
        json={"email": "modified@example.com"}
    )

    assert response.status_code == 404

    db_session.refresh(user)
    assert user.email == "other@example.com"

def test_admin_cannot_update_user_with_existing_email(
    client, db_session
):
    user1 = User(
        email="employee1@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )
    user2 = User(
        email="employee2@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )

    db_session.add_all([user1, user2])
    db_session.commit()
    db_session.refresh(user1)

    response = client.patch(
        f"/users/{user1.id}",
        json={"email": "employee2@example.com"}
    )

    assert response.status_code == 409

    #TEST DELETE EMPLOYEE
def test_admin_can_delete_employee(client, db_session):
    admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    db_session.add(admin)
    db_session.commit()

    employee = User(
        email="employee@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )
    db_session.add(employee)
    db_session.commit()
    db_session.refresh(employee)

    response = client.delete(f"/users/{employee.id}")

    assert response.status_code == 204
    assert db_session.get(User, employee.id) is None

def test_admin_cannot_delete_itself(client, db_session):
    response = client.delete("/users/1")

    assert response.status_code == 400
    assert response.json()["detail"] == "Non puoi eliminare il tuo account"

def test_employee_cannot_delete_user(employee_client, db_session):
    user = User(
        email="target@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    response = employee_client.delete(f"/users/{user.id}")

    assert response.status_code == 403
    assert db_session.get(User, user.id) is not None

def test_admin_cannot_delete_employee_from_another_organization(
    client, db_session
):
    organization = Organization(name="Another Organization")
    db_session.add(organization)
    db_session.commit()
    db_session.refresh(organization)
    logged_admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    db_session.add(logged_admin)
    db_session.commit()

    employee = User(
        email="other@example.com",
        password_hash="hashed",
        organization_id=organization.id,
        role="employee"
    )
    db_session.add(employee)
    db_session.commit()
    db_session.refresh(employee)

    response = client.delete(f"/users/{employee.id}")

    assert response.status_code == 404
    assert db_session.get(User, employee.id) is not None

def test_admin_cannot_delete_another_admin(client, db_session):
    logged_admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )

    db_session.add(logged_admin)
    db_session.commit()
    admin = User(
        email="another_admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)

    response = client.delete(f"/users/{admin.id}")

    assert response.status_code == 404
    assert db_session.get(User, admin.id) is not None

def test_admin_can_update_own_email(client, db_session):
    logged_admin = User(
        id=1,
        email="admin@example.com",
        password_hash="hashed",
        organization_id=1,
        role="admin"
    )
    
    db_session.add(logged_admin)
    db_session.commit()
    db_session.refresh(logged_admin)
    response = client.patch(
        "/users/me",
        json={"email": "newadmin@example.com"}
    )
    assert response.status_code == 200
    assert response.json()["email"] == "newadmin@example.com"

def test_employee_can_update_own_email(employee_client, db_session):
    logged_employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )
        
    db_session.add(logged_employee)
    db_session.commit()
    db_session.refresh(logged_employee)
    response = employee_client.patch(
        "/users/me",
        json={"email": "newemployee@example.com"}
    )
    assert response.status_code == 200
    assert response.json()["email"] == "newemployee@example.com"

def test_employee_can_update_own_password(employee_client, db_session):
    logged_employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )
        
    db_session.add(logged_employee)
    db_session.commit()
    db_session.refresh(logged_employee)
    response = employee_client.patch(
        "/users/me",
        json={"password": "newpassword"}
    )
    assert response.status_code == 200
    assert "password" not in response.json()
    assert "password_hash" not in response.json()
    assert verify_password("newpassword", logged_employee.password_hash)

def test_employee_cannot_update_own_password_empty(employee_client, db_session):
    logged_employee = User(
        id=2,
        email="employee@example.com",
        password_hash="test",
        organization_id=1,
        role="employee"
    )
        
    db_session.add(logged_employee)
    db_session.commit()
    db_session.refresh(logged_employee)
    response = employee_client.patch(
        "/users/me",
        json={"password": ""}
    )
    assert response.status_code == 422
    assert logged_employee.password_hash == "test"

def test_employee_cannot_update_own_email_already_exists(employee_client, db_session):
    logged_employee = User(
        id=2,
        email="employee@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )

    other_user = User(
        id=3,
        email="existing@example.com",
        password_hash="hashed",
        organization_id=1,
        role="employee"
    )

    db_session.add_all([logged_employee, other_user])
    db_session.commit()

    response = employee_client.patch(
        "/users/me",
        json={"email": "existing@example.com"}
    )

    assert response.status_code == 409
    assert logged_employee.email == "employee@example.com"

def test_unauthenticated_user_cannot_update_own_profile(client):
    client.app.dependency_overrides.pop(get_current_user, None)

    response = client.patch(
        "/users/me",
        json={"email": "newemail@example.com"}
    )

    assert response.status_code == 401
