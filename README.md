# Employee Attendance Management System

A three-tier web application for tracking employee attendance: employees register, log in, check in and check out once per day, and view their attendance history.

## Tech Stack

| Tier     | Technology                                   | Version                        |
|----------|----------------------------------------------|--------------------------------|
| Frontend | React + TypeScript (Create React App)        | React 18                       |
| Backend  | Node.js + Express + TypeScript               | **Node.js 22 LTS** (npm 10)    |
| Database | **PostgreSQL**                               | **PostgreSQL 16**              |
| Auth     | JWT (JSON Web Tokens), bcrypt password hashes |                               |

The Node.js version is pinned in `.nvmrc` and in the `engines` field of both `package.json` files. Use the same Node.js version on every server and in CI.

## Ports

| Component              | Port   | Notes                                                                 |
|------------------------|--------|-----------------------------------------------------------------------|
| Frontend (production)  | `80`   | Static files from `frontend/build/`, served by a web server of your choice |
| Frontend (development) | `3000` | `npm start` dev server; proxies `/api` to `localhost:5001`             |
| Backend API            | `5001` | Set with `PORT`; health check at `GET /health`                         |
| PostgreSQL             | `5432` | Default PostgreSQL port                                                |

## Project Structure

```
├── .nvmrc                  # Node.js version (22)
├── backend/                # Express API (TypeScript)
│   ├── db/migrations/      # SQL migration files, applied in filename order
│   ├── src/
│   │   ├── config/         # env.ts (settings), database.ts (PostgreSQL pool)
│   │   ├── db/migrate.ts   # migration runner
│   │   ├── middleware/     # JWT authentication
│   │   ├── models/         # TypeScript types and column mappings
│   │   ├── routes/         # auth, employees, attendance
│   │   └── server.ts
│   └── .env.example        # template for backend environment variables
├── frontend/               # React app (TypeScript)
└── README.md
```

## How the Tiers Connect

- The frontend calls the API with **relative paths** (`/api/...`). In production, the frontend and the API must be reachable on the **same domain**, with requests to `/api/*` routed to the backend and everything else to the frontend. No API URL is built into the frontend.
- The frontend is a single-page app: the web server serving it must return `index.html` for any path that isn't a real file (for example `/dashboard`), so client-side routes work on page refresh.
- The backend is **stateless**: sessions are JWTs held by the browser, so any number of backend instances can run behind a load balancer as long as they all share the same `JWT_SECRET` and database.
- Only the backend talks to PostgreSQL.

## Backend Environment Variables

Copy `backend/.env.example` to `backend/.env` for local development. Never commit a real `.env` file.

| Variable       | Required | Default                 | Description                                                                 |
|----------------|----------|-------------------------|-----------------------------------------------------------------------------|
| `JWT_SECRET`   | **Yes**  | —                       | Secret used to sign login tokens. At least 32 characters. The server **refuses to start** if it is missing or too short. Generate with `openssl rand -hex 32`. Must be identical on all backend instances. |
| `PORT`         | No       | `5001`                  | Port the API listens on                                                     |
| `CORS_ORIGINS` | No       | `http://localhost:3000` | Comma-separated origins allowed by CORS. Not needed when frontend and API share one domain. |
| `DB_HOST`      | No       | `localhost`             | PostgreSQL host                                                              |
| `DB_PORT`      | No       | `5432`                  | PostgreSQL port                                                              |
| `DB_NAME`      | No       | `attendance_db`         | Database name                                                                |
| `DB_USER`      | No       | `attendance_app`        | Database user                                                                |
| `DB_PASSWORD`  | No       | *(empty)*               | Database password                                                            |
| `DB_SSL`       | No       | `false`                 | Set to `true` to connect over TLS (required for Amazon RDS)                  |

The frontend needs no environment variables.

## Local Development

### 1. PostgreSQL

Install PostgreSQL 16, then create the database and an application user:

```sql
CREATE USER attendance_app WITH PASSWORD 'change-me';
CREATE DATABASE attendance_db OWNER attendance_app;
```

### 2. Backend

```bash
cd backend
cp .env.example .env        # then set JWT_SECRET and DB_PASSWORD
npm install
npm run migrate:dev         # create the tables
npm run dev                 # API on http://localhost:5001
```

### 3. Frontend

```bash
cd frontend
npm install
npm start                   # app on http://localhost:3000
```

## Building and Running for Production

### Backend

```bash
cd backend
npm ci
npm run build               # compiles TypeScript to backend/dist/
npm run migrate             # applies pending database migrations
npm start                   # runs node dist/server.js
```

`npm start` runs in the foreground. Run it under a process manager so it starts on boot and restarts if it crashes. The process exits on startup if `JWT_SECRET` is invalid or the database is unreachable.

### Frontend

```bash
cd frontend
npm ci
npm run build               # static site in frontend/build/
```

Serve the contents of `frontend/build/` with any web server (see *How the Tiers Connect* for its requirements).

> **CI note:** CI systems such as GitHub Actions set `CI=true`, and with it Create React App treats lint warnings as errors. The build passes with `CI=true` today; keep it that way rather than turning it off.

## Database

- **Engine:** PostgreSQL 16. Only standard PostgreSQL features are used, so the same schema runs unchanged on Amazon RDS for PostgreSQL.
- **Tables:** `employees`, `attendance` (one row per employee per day), and `schema_migrations` (tracks applied migrations).
- **Migrations:** SQL files in `backend/db/migrations/`, applied in filename order by `npm run migrate` (or `npm run migrate:dev` without a build). Each file runs once, inside a transaction. The runner takes a PostgreSQL advisory lock, so it is safe if several servers run it at the same time.
  - To change the schema, add a new numbered file (e.g. `002_add_column.sql`). Never edit a migration that has already been applied.
- **"Today":** check-in dates use the database's `CURRENT_DATE`, so all API servers agree on the date. It follows the database server's timezone setting.
- **Deleting an employee** also deletes their attendance records.

## API Endpoints

All endpoints except `register`, `login` and `/health` require the header `Authorization: Bearer <token>`.

| Method | Path                               | Description                                                   |
|--------|------------------------------------|---------------------------------------------------------------|
| GET    | `/health`                          | Health check, returns `200` with `{"status":"healthy"}`       |
| POST   | `/api/auth/register`               | Register an employee                                          |
| POST   | `/api/auth/login`                  | Log in, returns a JWT valid for 24 hours                      |
| GET    | `/api/employees`                   | List employees                                                |
| GET    | `/api/employees/:id`               | Get one employee                                              |
| PUT    | `/api/employees/:id`               | Update name, email, department or position                    |
| DELETE | `/api/employees/:id`               | Delete an employee                                            |
| POST   | `/api/attendance/checkin`          | Check in for today                                            |
| POST   | `/api/attendance/checkout`         | Check out for today                                           |
| GET    | `/api/attendance/status/today`     | Today's check-in/check-out status for the logged-in employee  |
| GET    | `/api/attendance/:employeeId`      | Attendance history; optional `?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` |
