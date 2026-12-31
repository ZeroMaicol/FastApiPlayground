
from datetime import datetime, timedelta, timezone

from app.src.users.models import User
from app.src.customers.models import Customer
from app.src.organizations.models import Organization
from app.src.tasks.models import Task

from app.src.dashboard.services import get_dashboard_summary


ORGANIZATION_ID = 1


# -------------------------
# HELPERS
# -------------------------


def create_test_user(
    db_session,
    email,
    role,
    organization_id=ORGANIZATION_ID,
):
    user = User(
        email=email,
        password_hash="hashed",
        organization_id=organization_id,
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


def create_test_customer(
    db_session,
    assigned_user=None,
    organization_id=ORGANIZATION_ID,
):
    customer = Customer(
        customer_type="individual",
        email=f"customer{db_session.query(Customer).count()}@example.com",
        organization_id=organization_id,
        assigned_user=assigned_user,
    )
    db_session.add(customer)
    db_session.flush()
    return customer


def create_test_task(
    db_session,
    status="todo",
    priority="medium",
    due_date=None,
    assigned_user=None,
    organization_id=ORGANIZATION_ID,
):
    task = Task(
        title="Attività di prova",
        organization_id=organization_id,
        status=status,
        priority=priority,
        due_date=due_date,
        assigned_user=assigned_user,
    )
    db_session.add(task)
    db_session.flush()
    return task


# -------------------------
# ADMIN
# -------------------------


def test_admin_gets_all_organization_statistics(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")

    create_test_customer(db_session, assigned_user=employee)
    create_test_customer(db_session)

    create_test_task(db_session, assigned_user=employee)
    create_test_task(db_session)

    summary = get_dashboard_summary(
        db_session,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert summary["customers"]["total"] == 2
    assert summary["tasks"]["total"] == 2


# -------------------------
# EMPLOYEE
# -------------------------


def test_employee_gets_only_assigned_statistics(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(
        db_session,
        "other@example.com",
        "employee",
    )

    create_test_customer(db_session, assigned_user=employee)
    create_test_customer(db_session, assigned_user=other_employee)
    create_test_customer(db_session)

    create_test_task(db_session, assigned_user=employee)
    create_test_task(db_session, assigned_user=other_employee)
    create_test_task(db_session)

    summary = get_dashboard_summary(
        db_session,
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert summary["customers"]["total"] == 1
    assert summary["tasks"]["total"] == 1


# -------------------------
# ORGANIZATION ISOLATION
# -------------------------


def test_dashboard_excludes_other_organization_data(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    other_organization = create_test_organization(db_session)

    create_test_customer(db_session)
    create_test_customer(db_session, organization_id=other_organization.id)

    create_test_task(db_session)
    create_test_task(db_session, organization_id=other_organization.id)

    summary = get_dashboard_summary(
        db_session,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert summary["customers"]["total"] == 1
    assert summary["tasks"]["total"] == 1


# -------------------------
# TASK STATISTICS
# -------------------------


def test_dashboard_calculates_task_status_and_priority_counts(
    db_session,
    data,
):
    admin = create_test_user(db_session, "admin@example.com", "admin")

    create_test_task(db_session, status="todo", priority="low")
    create_test_task(db_session, status="in_progress", priority="medium")
    create_test_task(db_session, status="completed", priority="high")
    create_test_task(db_session, status="todo", priority="high")

    summary = get_dashboard_summary(
        db_session,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    tasks = summary["tasks"]

    assert tasks["total"] == 4
    assert tasks["todo"] == 2
    assert tasks["in_progress"] == 1
    assert tasks["completed"] == 1

    assert tasks["by_priority"]["low"] == 1
    assert tasks["by_priority"]["medium"] == 1
    assert tasks["by_priority"]["high"] == 2


def test_dashboard_calculates_overdue_and_due_soon_tasks(
    db_session,
    data,
):
    admin = create_test_user(db_session, "admin@example.com", "admin")

    now = datetime.now(timezone.utc)

    create_test_task(
        db_session,
        due_date=now - timedelta(days=1),
    )

    create_test_task(
        db_session,
        due_date=now + timedelta(days=3),
    )

    create_test_task(
        db_session,
        status="completed",
        due_date=now - timedelta(days=2),
    )

    create_test_task(db_session, due_date=None)

    summary = get_dashboard_summary(
        db_session,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert summary["tasks"]["overdue"] == 1
    assert summary["tasks"]["due_soon"] == 1


# -------------------------
# EMPTY DASHBOARD
# -------------------------


def test_dashboard_returns_zero_counts_when_no_data_exists(
    db_session,
    data,
):
    admin = create_test_user(db_session, "admin@example.com", "admin")

    summary = get_dashboard_summary(
        db_session,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert summary["customers"]["total"] == 0
    assert summary["tasks"]["total"] == 0
    assert summary["tasks"]["todo"] == 0
    assert summary["tasks"]["overdue"] == 0
    assert summary["tasks"]["due_soon"] == 0
    assert summary["tasks"]["by_priority"] == {
        "low": 0,
        "medium": 0,
        "high": 0,
    }
