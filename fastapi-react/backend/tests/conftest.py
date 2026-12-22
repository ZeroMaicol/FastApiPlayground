import pytest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from fastapi.testclient import TestClient
from app.main import app
from app.core.database import get_db

from app.core.database import Base
from app.src.organizations.models import Organization
from app.core.dependencies import get_current_user
from app.src.users.models import User

# Importiamo i modelli per registrarli nel metadata
from app.src.customers.models import (
    Customer,
    IndividualCustomer,
    BusinessCustomer
)

class CsrfTestClient(TestClient):
    def request(self, method, url, **kwargs):
        unsafe_methods = {"POST", "PUT", "PATCH", "DELETE"}
        if method.upper() in unsafe_methods:
            headers = kwargs.get("headers") or {}
            kwargs["headers"] = headers
            if "X-CSRF-Token" not in headers:
                response = super().get("/users/csrf")
                csrf_token = response.cookies.get("csrf_token")
                headers["X-CSRF-Token"] = csrf_token
        return super().request(method, url, **kwargs)

@pytest.fixture
def db_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )

    TestingSessionLocal = sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False
    )

    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()

@pytest.fixture
def client(db_session, data):
    def override_get_db():
        yield db_session

    def override_get_current_user():
        return User(
            id=1,
            email="test@example.com",
            password_hash="test",
            organization_id=1,
            role="admin"
        )

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with CsrfTestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()

@pytest.fixture
def employee_client(db_session, data):
    def override_get_db():
        yield db_session

    def override_get_current_user():
        return User(
            id=2,
            email="employee@example.com",
            password_hash="test",
            organization_id=1,
            role="employee"
        )

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with CsrfTestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()

@pytest.fixture
def data(db_session):
    organization = Organization(id=1, name="Test Organization")
    db_session.add(organization)
    db_session.commit()

@pytest.fixture
def anonymous_client():
    app.dependency_overrides.clear()

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()