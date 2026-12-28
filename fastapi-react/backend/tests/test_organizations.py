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

ORGANIZATION_ID = 1

#TEST ORGANIZATIONS
def test_get_my_organization(client, data):
    response = client.get("/organizations/me")

    assert response.status_code == 200
    assert response.json() == {
        "id": 1,
        "name": "Test Organization"
    }

def test_admin_can_update_organization(client, data, db_session):
    response = client.patch(
        "/organizations/me",
        json={"name": "Nuova Organizzazione"}
    )

    assert response.status_code == 200
    assert response.json() == {
        "id": 1,
        "name": "Nuova Organizzazione"
    }

    organization = db_session.get(Organization, 1)
    assert organization.name == "Nuova Organizzazione"

def test_employee_cannot_update_organization(employee_client, data):
    response = employee_client.patch(
        "/organizations/me",
        json={"name": "Nome Modificato"}
    )

    assert response.status_code == 403

def test_admin_can_use_existing_organization_name(
    client,
    data,
    db_session
):
    second_organization = Organization(name="Second Organization")
    db_session.add(second_organization)
    db_session.commit()

    response = client.patch(
        "/organizations/me",
        json={"name": "Second Organization"}
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Second Organization"

    organization = db_session.get(Organization, 1)
    assert organization.name == "Second Organization"

def test_admin_cannot_update_organization_with_empty_name(client, data):
    response = client.patch(
        "/organizations/me",
        json={"name": ""}
    )

    assert response.status_code == 422

def test_admin_cannot_update_organization_with_whitespace_name(client, data):
    response = client.patch(
        "/organizations/me",
        json={"name": "   "}
    )

    assert response.status_code == 422

def test_admin_update_organization_strips_whitespace(client, data, db_session):
    response = client.patch(
        "/organizations/me",
        json={"name": "  Studio Rossi  "}
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Studio Rossi"

    organization = db_session.get(Organization, 1)
    assert organization.name == "Studio Rossi"