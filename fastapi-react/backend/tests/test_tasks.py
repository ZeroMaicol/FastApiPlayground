import pytest

from app.src.users.models import User
from app.src.customers.models import Customer
from app.src.organizations.models import Organization
from app.src.tasks.models import Task

from app.src.tasks.schemas import TaskCreate, TaskUpdate
from app.src.tasks.exceptions import (
    TaskCreationNotAllowedError,
    TaskNotAllowedError,
    TaskNotFoundError,
)

from app.src.tasks.services import (
    create_task,
    get_tasks,
    get_task_by_id,
    update_task,
    delete_task,
)

ORGANIZATION_ID = 1


# -------------------------
# HELPERS
# -------------------------


def create_test_user(
    db_session,
    email,
    role,
    organization_id=ORGANIZATION_ID,
    user_id=None,
):
    user = User(
        id=user_id,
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


def create_test_task(db_session, organization_id, assigned_user=None, customer=None):
    task = Task(
        title="Attività di prova",
        description="Descrizione di prova",
        organization_id=organization_id,
        assigned_user=assigned_user,
        customer=customer,
    )
    db_session.add(task)
    db_session.commit()
    db_session.refresh(task)
    return task


# -------------------------
# CREATE
# -------------------------


def test_admin_can_create_task(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")

    task_data = TaskCreate(
        title="Organizzare riunione",
        description="Preparare gli argomenti",
    )

    task = create_task(
        db_session,
        task_data,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert task.id is not None
    assert task.title == "Organizzare riunione"
    assert task.organization_id == ORGANIZATION_ID
    assert task.assigned_user_id is None


def test_admin_can_create_task_assigned_to_employee(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")

    task_data = TaskCreate(
        title="Chiamare cliente",
        assigned_user_id=employee.id,
    )

    task = create_task(
        db_session,
        task_data,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert task.assigned_user_id == employee.id


def test_employee_can_create_task_assigned_to_self(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")

    task_data = TaskCreate(
        title="Preparare preventivo",
    )

    task = create_task(
        db_session,
        task_data,
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert task.id is not None
    assert task.assigned_user_id == employee.id


def test_employee_cannot_create_task_assigned_to_another_user(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")

    task_data = TaskCreate(
        title="Attività non autorizzata",
        assigned_user_id=other_employee.id,
    )

    with pytest.raises(TaskCreationNotAllowedError):
        create_task(
            db_session,
            task_data,
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )

    assert db_session.query(Task).count() == 0


def test_admin_can_create_unassigned_task(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")

    task_data = TaskCreate(
        title="Organizzare riunione del team",
        assigned_user_id=None,
    )

    task = create_task(
        db_session,
        task_data,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert task.id is not None
    assert task.assigned_user_id is None


def test_cannot_create_task_for_customer_from_another_organization(
    db_session,
    data,
):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    other_organization = create_test_organization(db_session)

    customer = create_test_customer(
        db_session,
        organization_id=other_organization.id,
    )

    task_data = TaskCreate(
        title="Attività non autorizzata",
        customer_id=customer.id,
    )

    with pytest.raises(TaskNotFoundError):
        create_task(
            db_session,
            task_data,
            ORGANIZATION_ID,
            admin.id,
            admin.role,
        )

    assert db_session.query(Task).count() == 0


# -------------------------
# GET
# -------------------------


def test_admin_can_get_all_organization_tasks(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")

    create_test_task(db_session, ORGANIZATION_ID, employee)
    create_test_task(db_session, ORGANIZATION_ID)

    tasks = get_tasks(
        db_session,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert len(tasks) == 2


def test_employee_can_get_only_assigned_tasks(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    create_test_task(db_session, ORGANIZATION_ID, employee)
    create_test_task(db_session, ORGANIZATION_ID, other_employee)
    create_test_task(db_session, ORGANIZATION_ID)

    tasks = get_tasks(
        db_session,
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert len(tasks) == 1
    assert tasks[0].assigned_user_id == employee.id


def test_get_tasks_does_not_return_other_organization_tasks(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    other_organization = create_test_organization(db_session)

    create_test_task(db_session, ORGANIZATION_ID)
    create_test_task(db_session, other_organization.id)

    tasks = get_tasks(
        db_session,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert len(tasks) == 1
    assert tasks[0].organization_id == ORGANIZATION_ID


def test_admin_can_get_task_by_id(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    task = create_test_task(db_session, ORGANIZATION_ID)

    result = get_task_by_id(
        db_session,
        task.id,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert result.id == task.id


def test_employee_can_get_own_task_by_id(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    result = get_task_by_id(
        db_session,
        task.id,
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert result.id == task.id


def test_employee_cannot_get_another_users_task(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")

    task = create_test_task(db_session, ORGANIZATION_ID, other_employee)

    with pytest.raises(TaskNotFoundError):
        get_task_by_id(
            db_session,
            task.id,
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )


def test_cannot_get_task_from_another_organization(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    other_organization = create_test_organization(db_session)

    task = create_test_task(db_session, other_organization.id)

    with pytest.raises(TaskNotFoundError):
        get_task_by_id(
            db_session,
            task.id,
            ORGANIZATION_ID,
            admin.id,
            admin.role,
        )


# -------------------------
# UPDATE
# -------------------------


def test_admin_can_update_any_task(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    updated_task = update_task(
        db_session,
        task.id,
        TaskUpdate(title="Attività modificata dall'admin"),
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert updated_task.title == "Attività modificata dall'admin"


def test_admin_can_assign_task_to_employee(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID)

    updated_task = update_task(
        db_session,
        task.id,
        TaskUpdate(assigned_user_id=employee.id),
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert updated_task.assigned_user_id == employee.id


def test_admin_can_unassign_task(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    updated_task = update_task(
        db_session,
        task.id,
        TaskUpdate(assigned_user_id=None),
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert updated_task.assigned_user_id is None


def test_employee_can_update_own_task(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    updated_task = update_task(
        db_session,
        task.id,
        TaskUpdate(title="Attività aggiornata"),
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert updated_task.title == "Attività aggiornata"


def test_employee_cannot_update_another_users_task(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, other_employee)

    with pytest.raises(TaskNotFoundError):
        update_task(
            db_session,
            task.id,
            TaskUpdate(title="Modifica non autorizzata"),
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )


def test_employee_cannot_assign_task_to_another_user(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    with pytest.raises(TaskNotAllowedError):
        update_task(
            db_session,
            task.id,
            TaskUpdate(assigned_user_id=other_employee.id),
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )


def test_employee_cannot_unassign_own_task(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    updated_task = update_task(
        db_session,
        task.id,
        TaskUpdate(assigned_user_id=None),
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert updated_task.assigned_user_id == employee.id


def test_cannot_update_task_with_customer_from_another_organization(
    db_session,
    data,
):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    other_organization = create_test_organization(db_session)
    customer = create_test_customer(
        db_session,
        organization_id=other_organization.id,
    )
    task = create_test_task(db_session, ORGANIZATION_ID)

    with pytest.raises(TaskNotFoundError):
        update_task(
            db_session,
            task.id,
            TaskUpdate(customer_id=customer.id),
            ORGANIZATION_ID,
            admin.id,
            admin.role,
        )


# -------------------------
# DELETE
# -------------------------


def test_admin_can_delete_any_task(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    delete_task(
        db_session,
        task.id,
        ORGANIZATION_ID,
        admin.id,
        admin.role,
    )

    assert db_session.get(Task, task.id) is None


def test_employee_can_delete_own_task(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, employee)

    delete_task(
        db_session,
        task.id,
        ORGANIZATION_ID,
        employee.id,
        employee.role,
    )

    assert db_session.get(Task, task.id) is None


def test_employee_cannot_delete_another_users_task(db_session, data):
    employee = create_test_user(db_session, "employee@example.com", "employee")
    other_employee = create_test_user(db_session, "other@example.com", "employee")
    task = create_test_task(db_session, ORGANIZATION_ID, other_employee)

    with pytest.raises(TaskNotFoundError):
        delete_task(
            db_session,
            task.id,
            ORGANIZATION_ID,
            employee.id,
            employee.role,
        )

    assert db_session.get(Task, task.id) is not None


def test_admin_cannot_delete_task_from_another_organization(db_session, data):
    admin = create_test_user(db_session, "admin@example.com", "admin")
    other_organization = create_test_organization(db_session)
    task = create_test_task(db_session, other_organization.id)

    with pytest.raises(TaskNotFoundError):
        delete_task(
            db_session,
            task.id,
            ORGANIZATION_ID,
            admin.id,
            admin.role,
        )

    assert db_session.get(Task, task.id) is not None


# CREATE ROUTES


def test_admin_can_create_task_route(client, db_session):
    response = client.post(
        "/tasks",
        json={
            "title": "Organizzare riunione",
            "description": "Preparare gli argomenti",
            "status": "todo",
            "priority": "medium",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["title"] == "Organizzare riunione"
    assert data["description"] == "Preparare gli argomenti"
    assert data["status"] == "todo"
    assert data["priority"] == "medium"
    assert data["organization_id"] == ORGANIZATION_ID
    assert data["assigned_user_id"] is None

    task = db_session.query(Task).filter_by(title="Organizzare riunione").first()

    assert task is not None


def test_admin_can_create_task_assigned_to_employee_route(
    client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="employee_task@example.com",
        role="employee",
    )

    response = client.post(
        "/tasks",
        json={
            "title": "Contattare cliente",
            "description": "Confermare appuntamento",
            "assigned_user_id": employee.id,
        },
    )

    assert response.status_code == 201
    assert response.json()["assigned_user_id"] == employee.id


def test_employee_can_create_task_assigned_to_self_route(
    employee_client,
    db_session,
):
    create_test_user(
        db_session,
        email="employee@example.com",
        role="employee",
        user_id=2,
    )

    response = employee_client.post(
        "/tasks",
        json={
            "title": "Preparare documento",
            "description": "Preparare il documento richiesto",
        },
    )

    assert response.status_code == 201

    employee_id = employee_client.get("/users/me").json()["id"]

    assert response.json()["assigned_user_id"] == employee_id


def test_employee_cannot_create_task_assigned_to_another_user_route(
    employee_client,
    db_session,
):
    another_employee = create_test_user(
        db_session,
        email="another_employee@example.com",
        role="employee",
    )

    response = employee_client.post(
        "/tasks",
        json={
            "title": "Attività non consentita",
            "assigned_user_id": another_employee.id,
        },
    )

    assert response.status_code == 403


def test_admin_can_create_unassigned_task_route(client):
    response = client.post(
        "/tasks",
        json={
            "title": "Attività da assegnare",
        },
    )

    assert response.status_code == 201
    assert response.json()["assigned_user_id"] is None


def test_admin_cannot_assign_task_to_customer_from_another_organization_route(
    client,
    db_session,
):
    organization = create_test_organization(db_session)
    customer = create_test_customer(
        db_session,
        organization_id=organization.id,
    )

    response = client.post(
        "/tasks",
        json={
            "title": "Attività cliente esterno",
            "customer_id": customer.id,
        },
    )

    assert response.status_code == 404


def test_admin_cannot_assign_task_to_user_from_another_organization_route(
    client,
    db_session,
):
    organization = create_test_organization(db_session)
    employee = create_test_user(
        db_session,
        email="external_employee@example.com",
        role="employee",
        organization_id=organization.id,
    )

    response = client.post(
        "/tasks",
        json={
            "title": "Attività dipendente esterno",
            "assigned_user_id": employee.id,
        },
    )

    assert response.status_code == 404


def test_create_task_with_invalid_data_route(client):
    response = client.post(
        "/tasks",
        json={
            "title": "",
            "priority": "urgent",
        },
    )

    assert response.status_code == 422


# GET ROUTES


def test_admin_can_get_all_organization_tasks_route(
    client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="get_employee@example.com",
        role="employee",
    )

    task1 = create_test_task(db_session, ORGANIZATION_ID)
    task2 = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )

    response = client.get("/tasks")

    assert response.status_code == 200

    task_ids = [task["id"] for task in response.json()]

    assert task1.id in task_ids
    assert task2.id in task_ids


def test_employee_can_get_only_assigned_tasks_route(
    employee_client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="employee@example.com",
        role="employee",
        user_id=2,
    )
    employee_id = employee.id
    own_task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )
    print("Employee ID:", employee_id)
    print("Task assigned_user_id:", own_task.assigned_user_id)

    other_employee = create_test_user(
        db_session,
        email="other_get_employee@example.com",
        role="employee",
    )
    other_task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=other_employee,
    )

    response = employee_client.get("/tasks")

    assert response.status_code == 200

    task_ids = [task["id"] for task in response.json()]

    assert own_task.id in task_ids
    assert other_task.id not in task_ids


def test_admin_cannot_get_tasks_from_another_organization_route(
    client,
    db_session,
):
    organization = create_test_organization(db_session)
    task = create_test_task(db_session, organization.id)

    response = client.get("/tasks")

    assert response.status_code == 200

    task_ids = [item["id"] for item in response.json()]

    assert task.id not in task_ids


def test_admin_can_get_task_by_id_route(client, db_session):
    task = create_test_task(db_session, ORGANIZATION_ID)

    response = client.get(f"/tasks/{task.id}")

    assert response.status_code == 200
    assert response.json()["id"] == task.id


def test_employee_can_get_own_task_by_id_route(
    employee_client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="employee@example.com",
        role="employee",
        user_id=2,
    )

    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )

    response = employee_client.get(f"/tasks/{task.id}")

    assert response.status_code == 200
    assert response.json()["id"] == task.id


def test_employee_cannot_get_task_assigned_to_another_user_route(
    employee_client,
    db_session,
):
    another_employee = create_test_user(
        db_session,
        email="get_other_employee@example.com",
        role="employee",
    )
    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=another_employee,
    )

    response = employee_client.get(f"/tasks/{task.id}")

    assert response.status_code == 404


def test_admin_cannot_get_task_from_another_organization_route(
    client,
    db_session,
):
    organization = create_test_organization(db_session)
    task = create_test_task(db_session, organization.id)

    response = client.get(f"/tasks/{task.id}")

    assert response.status_code == 404


def test_get_nonexistent_task_route(client):
    response = client.get("/tasks/999999")

    assert response.status_code == 404


# UPDATE ROUTES


def test_admin_can_update_any_task_route(client, db_session):
    task = create_test_task(db_session, ORGANIZATION_ID)

    response = client.put(
        f"/tasks/{task.id}",
        json={
            "title": "Titolo aggiornato",
            "status": "in_progress",
            "priority": "high",
        },
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Titolo aggiornato"
    assert response.json()["status"] == "in_progress"
    assert response.json()["priority"] == "high"


def test_admin_can_assign_task_to_employee_route(
    client,
    db_session,
):
    task = create_test_task(db_session, ORGANIZATION_ID)
    employee = create_test_user(
        db_session,
        email="update_employee@example.com",
        role="employee",
    )

    response = client.put(
        f"/tasks/{task.id}",
        json={"assigned_user_id": employee.id},
    )

    assert response.status_code == 200
    assert response.json()["assigned_user_id"] == employee.id


def test_admin_can_unassign_task_route(client, db_session):
    employee = create_test_user(
        db_session,
        email="unassign_employee@example.com",
        role="employee",
    )
    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )

    response = client.put(
        f"/tasks/{task.id}",
        json={"assigned_user_id": None},
    )

    assert response.status_code == 200
    assert response.json()["assigned_user_id"] is None


def test_employee_can_update_own_task_route(
    employee_client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="employee@example.com",
        role="employee",
        user_id=2,
    )

    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )

    response = employee_client.put(
        f"/tasks/{task.id}",
        json={
            "title": "Attività aggiornata",
            "status": "completed",
        },
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Attività aggiornata"
    assert response.json()["status"] == "completed"


def test_employee_cannot_update_task_assigned_to_another_user_route(
    employee_client,
    db_session,
):
    another_employee = create_test_user(
        db_session,
        email="update_other_employee@example.com",
        role="employee",
    )
    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=another_employee,
    )

    response = employee_client.put(
        f"/tasks/{task.id}",
        json={"title": "Modifica non consentita"},
    )

    assert response.status_code == 404


def test_employee_cannot_assign_own_task_to_another_user_route(
    employee_client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="employee@example.com",
        role="employee",
        user_id=2,
    )

    another_employee = create_test_user(
        db_session,
        email="assign_other_employee@example.com",
        role="employee",
    )
    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )

    response = employee_client.put(
        f"/tasks/{task.id}",
        json={"assigned_user_id": another_employee.id},
    )

    assert response.status_code == 403


def test_employee_cannot_unassign_own_task_route(
    employee_client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="employee@example.com",
        role="employee",
        user_id=2,
    )

    employee_id = employee.id
    
    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )

    response = employee_client.put(
        f"/tasks/{task.id}",
        json={"assigned_user_id": None},
    )

    assert response.status_code == 200
    assert response.json()["assigned_user_id"] == employee_id


def test_admin_cannot_assign_task_to_customer_from_another_organization_on_update_route(
    client,
    db_session,
):
    task = create_test_task(db_session, ORGANIZATION_ID)
    organization = create_test_organization(db_session)
    customer = create_test_customer(
        db_session,
        organization_id=organization.id,
    )

    response = client.put(
        f"/tasks/{task.id}",
        json={"customer_id": customer.id},
    )

    assert response.status_code == 404


def test_update_nonexistent_task_route(client):
    response = client.put(
        "/tasks/999999",
        json={"title": "Titolo aggiornato"},
    )

    assert response.status_code == 404


# DELETE ROUTES


def test_admin_can_delete_any_task_route(client, db_session):
    task = create_test_task(db_session, ORGANIZATION_ID)

    response = client.delete(f"/tasks/{task.id}")

    assert response.status_code == 204
    assert db_session.query(Task).filter_by(id=task.id).first() is None


def test_employee_can_delete_own_task_route(
    employee_client,
    db_session,
):
    employee = create_test_user(
        db_session,
        email="employee@example.com",
        role="employee",
        user_id=2,
    )

    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=employee,
    )

    response = employee_client.delete(f"/tasks/{task.id}")

    assert response.status_code == 204
    assert db_session.query(Task).filter_by(id=task.id).first() is None


def test_employee_cannot_delete_task_assigned_to_another_user_route(
    employee_client,
    db_session,
):
    another_employee = create_test_user(
        db_session,
        email="delete_other_employee@example.com",
        role="employee",
    )
    task = create_test_task(
        db_session,
        ORGANIZATION_ID,
        assigned_user=another_employee,
    )

    response = employee_client.delete(f"/tasks/{task.id}")

    assert response.status_code == 404
    assert db_session.query(Task).filter_by(id=task.id).first() is not None


def test_admin_cannot_delete_task_from_another_organization_route(
    client,
    db_session,
):
    organization = create_test_organization(db_session)
    task = create_test_task(db_session, organization.id)

    response = client.delete(f"/tasks/{task.id}")

    assert response.status_code == 404
    assert db_session.query(Task).filter_by(id=task.id).first() is not None


def test_delete_nonexistent_task_route(client):
    response = client.delete("/tasks/999999")

    assert response.status_code == 404
