# FastApiPlayground

A full-stack CRM application built to explore and practice modern web development with **FastAPI, React, TypeScript, and PostgreSQL**.

The project provides an organization-based environment where administrators and employees can manage customers, customer notes, tasks, and dashboard analytics.

## Features

### Authentication & Authorization
- User registration and login.
- Cookie-based authentication using HTTP-only cookies.
- CSRF protection.
- Role-based access control (`admin` and `employee`).
- Password management and validation.

### Organization & User Management
- Organization creation and profile management.
- Employee creation, updating, and deletion.
- Organization-based user isolation.
- Different permissions for administrators and employees.

### Customer Management
- Support for individual and business customers.
- Customer creation, editing, and deletion.
- Customer assignment to employees.
- Role-based customer visibility.

### Customer Notes
- Create and manage notes associated with customers.
- Track customer-related information and interactions.

### Task Management
- Create, update, and delete tasks.
- Task priorities and statuses.
- Due dates and overdue tracking.
- Task visibility based on user roles and assignments.

### Dashboard & Analytics
- Customer and task statistics.
- Task status and priority breakdowns.
- Overdue and upcoming task information.
- Different dashboard views for administrators and employees.
- Responsive dashboard layout.

## Tech Stack

**Backend**
- Python 3.13
- FastAPI
- SQLAlchemy
- Alembic
- PostgreSQL
- Pydantic
- Pytest

**Frontend**
- React
- TypeScript
- Vite
- Chakra UI
- React Router
- Axios
- Vitest
- React Testing Library

**Infrastructure & Tools**
- Docker
- Docker Compose
- Git and GitHub
- GitHub Actions
- Neon
- Render
- Vercel

## Project Structure

```text
FastApiPlayground/
├── .github/
│   └── workflows/
│       ├── frontend-tests.yml
│       └── tests.yml
├── fastapi-react/
│   ├── backend/
│   │   ├── alembic/
│   │   │   ├── versions/
│   │   │   └── env.py
│   │   ├── app/
│   │   │   ├── core/
│   │   │   ├── src/
│   │   │   │   ├── customers/
│   │   │   │   ├── customer_notes/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── organizations/
│   │   │   │   ├── tasks/
│   │   │   │   └── users/
│   │   │   └── main.py
│   │   ├── tests/
│   │   ├── .env.example
│   │   ├── alembic.ini
│   │   ├── DockerFile
│   │   ├── requirements.txt
│   │   └── requirements-dev.txt
│   ├── frontend/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   ├── components/
│   │   │   │   ├── customers/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── layout/
│   │   │   │   ├── profile/
│   │   │   │   └── tasks/
│   │   │   ├── context/
│   │   │   ├── hooks/
│   │   │   ├── pages/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── App.css
│   │   │   ├── App.tsx
│   │   │   ├── index.css
│   │   │   ├── main.tsx
│   │   │   └── theme.ts
│   │   ├── tests/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   └── utils/
│   │   ├── DockerFile
│   │   ├── package.json
│   │   └── vercel.json
│   ├── .env.example
│   └── docker-compose.yml
├── .gitignore
├── LICENSE
└── README.md
```

## Getting Started

### Prerequisites

- Docker Desktop
- Docker Compose

### Environment Configuration

The project uses two environment example files:

- `fastapi-react/.env.example`: environment variables for Docker Compose and PostgreSQL.
- `fastapi-react/backend/.env.example`: environment variables for running the backend locally.

Copy the appropriate example file and configure the required values.

For Docker Compose, create the environment file.

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

To run the backend locally, create its environment file.

**Windows (PowerShell):**

```powershell
Copy-Item backend/.env.example backend/.env
```

**Linux / macOS:**

```bash
cp backend/.env.example backend/.env
```

Replace the placeholder secrets and database credentials with your own values.

### Run the Application

Navigate to the project directory:

```bash
cd fastapi-react
```

Build and start the containers:

```bash
docker compose up --build
```

The application will be available at:

- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:8000
- **API documentation:** http://localhost:8000/docs

## Deployment

The application is deployed using the following services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| PostgreSQL Database | Neon |
| Source Code & CI | GitHub |

### Production URLs

- **Application:** https://fast-api-playground.vercel.app
- **Backend API:** https://fastapiplayground.onrender.com
- **API Documentation:** https://fastapiplayground.onrender.com/docs

### Deployment Architecture

The frontend is hosted on Vercel and communicates with the FastAPI backend hosted on Render.

API requests are routed through a same-origin proxy configured in `frontend/vercel.json`. This allows the frontend to communicate with the backend through the Vercel domain, avoiding third-party cookie restrictions.

The backend connects to a PostgreSQL database hosted on Neon.

### Environment Variables

Production environment variables are configured directly through the respective hosting platforms.

- **Render:** Backend configuration, database connection, authentication secrets, and application settings.
- **Neon:** Managed PostgreSQL database.

The frontend uses a same-origin API proxy, so no production API URL environment variable is required.

Sensitive values and production secrets are never committed to the repository.

### Deployment Workflow

The project uses GitHub as its source repository.

Changes are developed on feature branches and merged into `main` through Pull Requests.

Both GitHub Actions workflows automatically run backend and frontend tests on Pull Requests targeting `main` and on pushes to `main`.

Vercel automatically deploys the frontend when changes are pushed to `main`.

Render deploys the backend after the required GitHub Actions CI checks have passed.

Database schema changes are managed using Alembic migrations.

## Database Migrations

The project uses **Alembic** to manage PostgreSQL database schema migrations.

Migration scripts are stored in `backend/alembic/versions/`, while the Alembic configuration is defined in `backend/alembic.ini`.

Migrations are not executed automatically when the backend container starts in the local Docker environment. They can be applied manually using the commands below.

In production, pending migrations are automatically applied during the Render backend build process using `alembic upgrade head`.

When using Docker Compose, the Alembic directory is mounted as a volume. This means migration files generated inside the backend container are automatically saved to the corresponding local project directory.

### Common Commands

Run these commands from the `fastapi-react` directory.

**Generate a new migration:**

```bash
docker compose exec backend alembic revision --autogenerate -m "migration description"
```

**Apply pending migrations:**

```bash
docker compose exec backend alembic upgrade head
```

**Check the current database revision:**

```bash
docker compose exec backend alembic current
```

**View migration history:**

```bash
docker compose exec backend alembic history
```

Autogenerated migration scripts should always be reviewed before being applied.

## Testing

The project includes automated tests for both backend and frontend components.

**Backend:** Pytest

**Frontend:** Vitest and React Testing Library

Tests cover API endpoints, application logic, components, and user interactions.

## Continuous Integration

The project uses **GitHub Actions** to automatically run backend and frontend tests.

### Backend Tests

The backend workflow runs on:
- Pushes to `main`.
- Pull Requests targeting `main`.

Environment:
- Ubuntu Latest
- Python 3.13
- SQLite test database
- Pytest

### Frontend Tests

The frontend workflow runs on:
- Pushes to `main`.
- Pull Requests targeting `main`.

Environment:
- Ubuntu Latest
- Node.js 22
- npm

Dependencies are installed using `npm ci`, and tests are executed with:

```bash
npm run test:run
```

These workflows help ensure that backend and frontend changes pass their automated test suites before being merged.

## Security

Security measures implemented in the project include:

- HTTP-only authentication cookies.
- CSRF protection.
- Password hashing.
- JWT-based authentication.
- Role-based authorization.
- Organization-level data isolation.
- Input validation through Pydantic.

## Project Goals

This project was developed as a practical learning experience to strengthen full-stack development skills, with particular focus on:

- Building REST APIs with FastAPI.
- Designing relational databases and managing migrations.
- Developing reusable React components with TypeScript.
- Implementing authentication and authorization.
- Writing automated tests.
- Containerizing applications with Docker.
- Using GitHub workflows for version control and continuous integration.
- Deploying full-stack applications to production environments.

