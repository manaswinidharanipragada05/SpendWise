# SpendWise – Smart Expense Management & Financial Awareness Application

> **Track your money, improve your habits.**

SpendWise is a full-stack personal finance and expense management platform built with React, TypeScript, Vite, Node.js, Express.js, and Supabase (PostgreSQL + Auth).

---

## Project Structure

```text
SpendWise/
├── backend/                     # Express.js REST API (Expenses, Analytics & Insights)
│   ├── src/
│   │   ├── analytics/           # Analytics, budget status & smart insights module
│   │   ├── config/              # Environment configuration loader (env.js)
│   │   ├── constants/           # Shared category constants
│   │   ├── controllers/         # HTTP request/response handlers
│   │   ├── middleware/          # Auth placeholder, validation & error handling
│   │   ├── repositories/        # Repository interfaces & in-memory implementation
│   │   ├── routes/              # Express API routes
│   │   ├── services/            # Business logic layer
│   │   ├── utils/               # API response & error helpers
│   │   ├── app.js               # Express app factory
│   │   └── server.js            # HTTP server entrypoint
│   ├── tests/                   # Node test runner suites
│   ├── .env.example             # Backend environment template
│   ├── .gitignore
│   ├── package.json
│   └── README.md
├── frontend/                    # React + TypeScript + Vite web application
│   ├── src/
│   │   ├── components/          # UI views, modals & common layout components
│   │   ├── context/             # Global AppContext & Supabase state sync
│   │   ├── data/                # Default categories & initial state
│   │   ├── lib/                 # Supabase browser client initialization
│   │   ├── types/               # TypeScript & Supabase database types
│   │   └── utils/               # Formatting & PDF export utilities
│   ├── supabase/                # PostgreSQL schema & SQL migrations
│   ├── .env.example             # Frontend environment template
│   ├── .gitignore
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── README.md
├── docs/                        # Project documentation
├── .gitignore                   # Root Git ignore rules
└── README.md                    # Root project documentation
```

---

## Environment Variable Configuration

Each application manages its own `.env` file—never share backend secrets with the frontend.

| Application | File Path | Template | Who Reads It |
| --- | --- | --- | --- |
| **Backend** | `backend/.env` | [`backend/.env.example`](backend/.env.example) | Node.js / Express (`dotenv/config`) |
| **Frontend** | `frontend/.env` (or `frontend/.env.local`) | [`frontend/.env.example`](frontend/.env.example) | Vite (only `VITE_*` variables are exposed to the browser) |

### Backend Environment Variables (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
STORAGE_DRIVER=memory

# Supabase & PostgreSQL (for database & JWT verification integration)
DATABASE_URL=postgresql://postgres:<URL_ENCODED_PASSWORD>@db.<project-ref>.supabase.co:5432/postgres
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_JWT_SECRET=<your-supabase-jwt-secret>
```

> **Note:** If your PostgreSQL password contains special characters (`#`, `$`, `@`, `:`, `/`, `?`), URL-encode them in `DATABASE_URL` (for example, `#` -> `%23`, `$` -> `%24`).

### Frontend Environment Variables (`frontend/.env`)

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-or-publishable-key>
VITE_API_BASE_URL=http://localhost:5000
```

---

## Database & Supabase Configuration

1. Create a project in [Supabase](https://supabase.com/).
2. Run [`frontend/supabase/schema.sql`](frontend/supabase/schema.sql) in the Supabase SQL Editor if setting up tables and Row-Level Security (RLS) policies from scratch.
3. Run [`frontend/supabase/migrations/20261202000000_contribute_to_savings_goal.sql`](frontend/supabase/migrations/20261202000000_contribute_to_savings_goal.sql) once in the Supabase SQL Editor to enable atomic savings goal contributions.
4. Copy your Project URL and `anon`/publishable key into `frontend/.env`.
5. Copy your PostgreSQL connection string and JWT secret into `backend/.env`.

---

## Installation & Setup

### Prerequisites
- **Node.js** v20+ and **npm**

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
```

---

## Running & Building

### Development Startup

Run the backend and frontend in separate terminals:

```bash
# Terminal 1 – Backend API (http://localhost:5000)
cd backend
npm run dev
```

```bash
# Terminal 2 – Frontend App (http://localhost:3000)
cd frontend
npm run dev
```

### Testing & Linting

```bash
# Backend unit & API tests
cd backend
npm test

# Frontend TypeScript check
cd frontend
npm run lint
```

### Production Build

```bash
# Build frontend static bundle into frontend/dist/
cd frontend
npm run build

# Preview production frontend build
npm run preview

# Start backend in production mode
cd backend
NODE_ENV=production npm start
```

---

## Git Workflow

1. Always work on a feature branch (`git checkout -b feature/<name>`).
2. Keep `.env`, `.env.local`, `node_modules/`, and `dist/` untracked (verified via `.gitignore`).
3. Keep `.env.example` files updated and committed when adding new configuration variables—with placeholder values only.
4. Run `npm test` (backend) and `npm run lint && npm run build` (frontend) before opening a pull request.

---

## Security Guidelines

- **Never commit `.env` files** or real credentials, passwords, or JWT secrets to Git.
- **Never expose backend secrets** (`DATABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) in `frontend/.env` or prefix them with `VITE_`.
- Only `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_ANON_KEY` belong in the frontend; all database access from the browser is governed by Supabase Row-Level Security (RLS).
- If a secret is ever accidentally committed, rotate it immediately in the Supabase Dashboard.
