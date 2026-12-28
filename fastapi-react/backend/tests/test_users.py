import pytest

from fastapi import HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials

from app.core.security import hash_password, verify_password, create_access_token

from app.src.organizations.models import Organization

from app.src.users.models import User
from app.src.users.schemas import UserProfileUpdate, UserLogin, UserRegister, EmployeeCreate
from app.src.users.services import update_user_profile, login_user

from app.core.dependencies import get_current_user

from pydantic import ValidationError

from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import settings


ORGANIZATION_ID = 1

def create_request_with_cookie(token: str) -> Request:
    return Request({
        "type": "http",
        "headers": [
            (b"cookie", f"access_token={token}".encode())
        ]
    })

def get_csrf_headers(client):
    response = client.get("/users/csrf")
    csrf_token = response.cookies.get("csrf_token")
    return {"X-CSRF-Token": csrf_token}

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
        other_organization = Organization(
            id=2,
            name="Other Organization"
        )
        db_session.add(other_organization)
        db_session.flush()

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

def test_update_password_increments_token_version(db_session, data):
    user = User(
        email="version@test.it",
        password_hash=hash_password("OldPassword123!"),
        organization_id=1,
        role="admin",
        token_version=0
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    user_data = UserProfileUpdate(password="NewPassword123!")

    updated_user = update_user_profile(
        db_session,
        user.id,
        user_data,
        1
    )

    assert updated_user is not None
    assert updated_user.token_version == 1
    assert verify_password("NewPassword123!", updated_user.password_hash)

def test_old_token_is_invalid_after_password_change(db_session, data):
    user = User(
        email="token@test.it",
        password_hash=hash_password("OldPassword123!"),
        organization_id=1,
        role="admin",
        token_version=0
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    old_token = create_access_token(
        user.id,
        user.organization_id,
        user.token_version
    )

    update_user_profile(
        db_session,
        user.id,
        UserProfileUpdate(password="NewPassword123!"),
        1
    )
    request = create_request_with_cookie(old_token)

    with pytest.raises(HTTPException) as error:
        get_current_user(request=request, db=db_session)

    assert error.value.status_code == 401

def test_new_token_works_after_password_change(db_session, data):
    user = User(
        email="newtoken@test.it",
        password_hash=hash_password("OldPassword123!"),
        organization_id=1,
        role="admin",
        token_version=0
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    update_user_profile(
        db_session,
        user.id,
        UserProfileUpdate(password="NewPassword123!"),
        1
    )

    token_response = login_user(
        db_session,
        UserLogin(
            email="newtoken@test.it",
            password="NewPassword123!"
        )
    )

    request = create_request_with_cookie(token_response.access_token)

    authenticated_user = get_current_user(
        request=request,
        db=db_session
    )

    assert authenticated_user.id == user.id
    assert authenticated_user.token_version == 1

@pytest.mark.parametrize("schema,data", [
    (UserRegister, {
        "email": "test@example.com",
        "password": "short",
        "organization_name": "Test"
    }),
    (UserLogin, {
        "email": "test@example.com",
        "password": "short"
    }),
    (EmployeeCreate, {
        "email": "test@example.com",
        "password": "short"
    }),
    (UserProfileUpdate, {
        "password": "short"
    })
])
def test_password_too_short(schema, data):
    with pytest.raises(ValidationError):
        schema(**data)

@pytest.mark.parametrize("schema,data", [
    (UserRegister, {
        "email": "test@example.com",
        "password": "a" * 129,
        "organization_name": "Test"
    }),
    (UserLogin, {
        "email": "test@example.com",
        "password": "a" * 129
    }),
    (EmployeeCreate, {
        "email": "test@example.com",
        "password": "a" * 129
    }),
    (UserProfileUpdate, {
        "password": "a" * 129
    })
])
def test_password_too_long(schema, data):
    with pytest.raises(ValidationError):
        schema(**data)   


@pytest.mark.parametrize("schema,data", [
    (UserRegister, {
        "email": "test@example.com",
        "password": "        ",
        "organization_name": "Test"
    }),
    (UserLogin, {
        "email": "test@example.com",
        "password": "        "
    }),
    (EmployeeCreate, {
        "email": "test@example.com",
        "password": "        "
    }),
    (UserProfileUpdate, {
        "password": "        "
    })
])
def test_password_only_spaces(schema, data):
    with pytest.raises(ValidationError):
        schema(**data)

def test_expired_token_is_rejected(db_session, data):
    user = User(
        email="expired@test.it",
        password_hash=hash_password("Password123!"),
        organization_id=1,
        role="admin",
        token_version=0
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    expired_payload = {
        "sub": str(user.id),
        "organization_id": user.organization_id,
        "token_version": user.token_version,
        "exp": datetime.now(timezone.utc) - timedelta(minutes=1)
    }

    expired_token = jwt.encode(
        expired_payload,
        settings.JWT_SECRET,
        algorithm=settings.JWT_ALGORITHM
    )

    request = create_request_with_cookie(expired_token)

    with pytest.raises(HTTPException) as error:
        get_current_user(request=request, db=db_session)

    assert error.value.status_code == 401

def test_login_with_nonexistent_email(client):
    response = client.post(
        "/users/login",
        json={
            "email": "missing@test.it",
            "password": "Password123!"
        },
        headers=get_csrf_headers(client)
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Email o password non corrette"

def test_login_with_wrong_password(client, db_session):
    user = User(
        email="login@test.it",
        password_hash=hash_password("CorrectPassword123!"),
        organization_id=1,
        role="admin",
        token_version=0
    )
    db_session.add(user)
    db_session.commit()

    response = client.post(
        "/users/login",
        json={
            "email": "login@test.it",
            "password": "WrongPassword123!"
        },
        headers=get_csrf_headers(client)
    )

    assert response.status_code == 401

def test_login_success(client, db_session):
    user = User(
        email="success@test.it",
        password_hash=hash_password("Password123!"),
        organization_id=1,
        role="admin",
        token_version=0
    )
    db_session.add(user)
    db_session.commit()

    response = client.post(
        "/users/login",
        json={
            "email": "success@test.it",
            "password": "Password123!"
        },
        headers=get_csrf_headers(client)
    )

    assert response.status_code == 200
    assert "access_token" in response.cookies
    assert response.status_code == 200
    assert response.json() == {"message": "Login effettuato"}
    cookie = response.cookies.get("access_token")
    assert cookie is not None

def test_employee_cannot_get_users(employee_client):
    response = employee_client.get("/users/")

    assert response.status_code == 403

def test_unauthenticated_user_cannot_get_profile(anonymous_client):
    response = anonymous_client.get("/users/me")

    assert response.status_code == 401

def test_register_rejects_extra_fields(client):
    response = client.post(
        "/users/register",
        json={
            "email": "extra@test.it",
            "password": "Password123!",
            "organization_name": "Test",
            "role": "admin"
        }
    )

    assert response.status_code == 422

def test_register_rejects_short_password(client):
    response = client.post(
        "/users/register",
        json={
            "email": "short@test.it",
            "password": "short",
            "organization_name": "Test"
        }
    )

    assert response.status_code == 422

def test_login_without_csrf_token_is_rejected(anonymous_client):
    response = anonymous_client.post(
        "/users/login",
        json={
            "email": "test@test.it",
            "password": "Password123!"
        }
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Invalid CSRF token"

def test_login_with_different_csrf_tokens_is_rejected(anonymous_client):
    anonymous_client.cookies.set("csrf_token", "token-cookie")
    response = anonymous_client.post(
        "/users/login",
        json={
            "email": "test@test.it",
            "password": "Password123!"
        },
        headers={"X-CSRF-Token": "token-header"}
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Invalid CSRF token"

def test_login_with_invalid_csrf_signature_is_rejected(anonymous_client):
    invalid_token = "fake-token.invalid-signature"
    anonymous_client.cookies.set("csrf_token", "token-cookie")
    response = anonymous_client.post(
        "/users/login",
        json={
            "email": "test@test.it",
            "password": "Password123!"
        },
        headers={"X-CSRF-Token": invalid_token}
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Invalid CSRF token"

def test_login_with_valid_csrf_token(client):
    csrf_response = client.get("/users/csrf")

    csrf_token = csrf_response.cookies.get("csrf_token")

    response = client.post(
        "/users/login",
        json={
            "email": "missing@test.it",
            "password": "Password123!"
        },
        headers={"X-CSRF-Token": csrf_token}
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Email o password non corrette"

def test_logout_deletes_auth_and_csrf_cookies(client):
    client.get("/users/csrf")

    response = client.post("/users/logout")

    assert response.status_code == 200

    assert response.cookies.get("access_token") is None
    assert response.cookies.get("csrf_token") is None