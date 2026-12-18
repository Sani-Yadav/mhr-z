# Mahima HR Consultancy HRM
## URLS: https://mhr-zz.onrender.com/

A web based HR management system for managing company employees, attendance, payroll information, HR documents, and company administration. The application uses a React frontend and a Django REST Framework backend.

## Features

- Company registration and account approval workflow
- Employee records and organization profiles
- Attendance tracking and reporting
- Payroll information and HR reports
- Appointment letters, employee forms, and HR checklist generation
- Support desk and notifications
- Separate company administrator and super administrator workspaces
- Django administration for managing application data

## Technology

- **Frontend:** React 18, Vite, React Router, Bootstrap
- **Backend:** Python, Django 4.2, Django REST Framework
- **Authentication:** JSON Web Tokens (JWT)
- **Database:** SQLite for local development; PostgreSQL can be configured with `DATABASE_URL`
- **Deployment:** Render configuration is provided in `render.yaml`

## Project structure

```text
backend/                         Django project and REST API
  myapp/                         Models, API views, serializers, migrations
  myproject/                     Django settings and URL configuration
  create_superuser.py            Initialize the super admin from environment variables
frontend/hr-consultancy-react/   React application
build.sh                         Build frontend and prepare backend for deployment
render.yaml                      Render service configuration
```

## Run locally

### 1. Install backend dependencies

From the repository root, create and activate a virtual environment, then install the Python requirements:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
```

If PowerShell blocks virtual environment activation, use Command Prompt and run `.venv\Scripts\activate.bat`.

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env`. Set a private Django key and the super admin credentials:

```env
DEBUG=True
SECRET_KEY=replace-with-a-long-random-secret
DJANGO_SUPERUSER_EMAIL=admin@example.com
DJANGO_SUPERUSER_PASSWORD=replace-with-a-strong-password
```

Generate a Django secret key with:

```powershell
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Keep `backend/.env` private. It is ignored by Git and must never be committed.

### 3. Initialize the database and super admin

```powershell
cd backend
python create_superuser.py
```

This command applies database migrations and creates or updates the account named by `DJANGO_SUPERUSER_EMAIL`. The account is assigned the super admin role for the application and Django admin. Running the command again updates that account's password to the value currently set in the environment.

### 4. Start Django

From the `backend` directory:

```powershell
python manage.py runserver
```

Django serves the application at `http://127.0.0.1:8000/`.

### 5. Start the React development server (optional)

Open a second terminal at the repository root:

```powershell
cd frontend/hr-consultancy-react
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173/`. The development server proxies `/api` requests to Django on port 8000.

## Important routes

| Page | Local URL |
| --- | --- |
| Public site | `http://127.0.0.1:8000/` |
| Super admin dashboard | `http://127.0.0.1:8000/super-admin/dashboard` |
| Django admin | `http://127.0.0.1:8000/django-admin/` |
| API root | `http://127.0.0.1:8000/api/` |

Sign in to the application using the super admin email and password configured above. The Django admin interface uses the same account.

## API overview

Application API endpoints are mounted under `/api/`. Common endpoints include:

- `POST /api/register/` — register a company administrator
- `POST /api/login/` — authenticate and receive JWT tokens
- `GET /api/super-admin/pending-approvals/` — list pending company approvals
- `POST /api/super-admin/approve-user/<user_id>/` — approve a company administrator
- `POST /api/super-admin/reject-user/<user_id>/` — reject a company administrator

Authenticated endpoints use JWT bearer tokens. See `backend/myapp/urls.py` for the full route list.

## Deployment on Render

The repository includes a Render service definition. The build script builds the React app, installs backend requirements, collects static assets, applies migrations, and runs the super admin initialization script.

Configure these environment variables in the Render service settings:

| Variable | Purpose |
| --- | --- |
| `DEBUG` | Set to `false` in production |
| `SECRET_KEY` | A unique, private Django secret key |
| `DATABASE_URL` | PostgreSQL connection URL, if using PostgreSQL |
| `DJANGO_SUPERUSER_EMAIL` | Super admin sign-in email |
| `DJANGO_SUPERUSER_PASSWORD` | Strong super admin password |

The initialization script runs during each build. Keep the super admin variables configured so the account remains available; the configured password is applied whenever the script runs.

## Security notes

- Never commit `.env` files, database files, credentials, or private employee data.
- Use a unique `SECRET_KEY` and a strong super admin password outside local development.
- Set `DEBUG=false` in production and review allowed hosts, CORS, and CSRF settings before exposing the service publicly.
- The repository's local SQLite database is not included in Git. Use a persistent database for production deployments.

## License

No license file is currently included. All rights are reserved unless the repository owner adds a license.
