
from app.src.users.models import User
from app.src.customers.models import Customer
from app.src.tasks.models import Task

ORGANIZATION_ID = 1


def create_test_user(
    db_session,
    email,
    role,
    user_id=None,
):
    user = User(
        id=user_id,
        email=email,
        password_hash="hashed",
        organization_id=ORGANIZATION_ID,
        role=role,
    )
    db_session.add(user)
    db_session.flush()
    return user


def create_test_customer(db_session, assigned_user=None):
    customer = Customer(
        customer_type="individual",
        email=f"customer{db_session.query(Customer).count()}@example.com",
        organization_id=ORGANIZATION_ID,
        assigned_user=assigned_user,
    )
    db_session.add(customer)
    db_session.flush()
    return customer


def create_test_task(db_session, assigned_user=None):
    task = Task(
        title="Attività di prova",
        organization_id=ORGANIZATION_ID,
        assigned_user=assigned_user,
    )
    db_session.add(task)
    db_session.commit()
    db_session.refresh(task)
    return task


# -------------------------
# ADMIN
# -------------------------


def test_admin_can_get_dashboard_summary_route(client, db_session):
    employee = create_test_user(
        db_session,
        "dashboard_employee@example.com",
        "employee",
    )

    create_test_customer(db_session, assigned_user=employee)
    create_test_customer(db_session)

    create_test_task(db_session, assigned_user=employee)
    create_test_task(db_session)

    response = client.get("/dashboard/summary")

    assert response.status_code == 200

    data = response.json()

    assert data["customers"]["total"] == 2
    assert data["tasks"]["total"] == 2


# -------------------------
# EMPLOYEE
# -------------------------


def test_employee_can_get_own_dashboard_summary_route(
    employee_client,
    db_session,
):
    employee = create_test_user(
        db_session,
        "dashboard_employee@example.com",
        "employee",
        user_id=2,
    )

    other_employee = create_test_user(
        db_session,
        "dashboard_other@example.com",
        "employee",
    )

    create_test_customer(db_session, assigned_user=employee)
    create_test_customer(db_session, assigned_user=other_employee)
    create_test_customer(db_session)

    create_test_task(db_session, assigned_user=employee)
    create_test_task(db_session, assigned_user=other_employee)
    create_test_task(db_session)

    response = employee_client.get("/dashboard/summary")

    assert response.status_code == 200

    data = response.json()

    assert data["customers"]["total"] == 1
    assert data["tasks"]["total"] == 1


# -------------------------
# AUTHENTICATION
# -------------------------


def test_unauthenticated_user_cannot_get_dashboard_summary_route(
    anonymous_client,
):
    response = anonymous_client.get("/dashboard/summary")

    assert response.status_code == 401
