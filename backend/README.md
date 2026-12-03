# SpendWise Backend – Expense Management Module

REST API module for **Expense Management** in the SpendWise application, built with Node.js, Express.js, and ES Modules (`import`/`export`).

> **Storage Modes:**  
> - **PostgreSQL (`STORAGE_DRIVER=postgres`):** Persistent storage backed by PostgreSQL (`src/repositories/postgresExpenseRepository.js`), using `DATABASE_URL`. Recommended for production (including Render + Supabase).  
> - **In-Memory (`STORAGE_DRIVER=memory`):** Optional development fallback (`src/repositories/inMemoryExpenseRepository.js`) where expenses reset when the server restarts.

---

## Setup & Running

```bash
cd backend
cp .env.example .env
npm install
npm run migrate        # optional: runs SQL migrations manually (also runs automatically on startup when STORAGE_DRIVER=postgres)
npm run dev            # starts with file watching on http://localhost:5000
```

Run automated tests:

```bash
npm test
```

### Render Deployment Environment Variables

Configure the following environment variables in your Render service:

- `NODE_ENV=production`
- `STORAGE_DRIVER=postgres`
- `DATABASE_URL=<your Supabase PostgreSQL connection string>`
- `SUPABASE_URL=<your Supabase project URL>`
- `CORS_ORIGIN=<your deployed frontend URL>`

---

## Approved Expense Categories

Defined centrally in `src/constants/categories.js`:

- `Housing`
- `Food & Dining`
- `Shopping`
- `Utilities & Others`
- `Transportation`
- `Entertainment`
- `Health & Fitness`

---

## API Endpoints

Base URL: `http://localhost:5000`

### Response Format

**Success:**
```json
{
  "success": true,
  "message": "Expense added successfully",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Invalid expense data",
  "errors": ["Amount must be a valid positive number"]
}
```

### 1. Health Check
- `GET /api/health`

### 2. Get Expense Categories
- `GET /api/expenses/categories`

### 3. Add Expense
- `POST /api/expenses`
- **Request Body:**
  ```json
  {
    "title": "Grocery Shopping",
    "amount": 1250.5,
    "category": "Food & Dining",
    "description": "Weekly fruits and vegetables",
    "date": "2026-11-15",
    "time": "06:30 PM",
    "account": "UPI Payment",
    "status": "Completed"
  }
  ```
- **Required fields:** `title` (1–120 chars), `amount` (positive number), `category` (from approved list), `date` (`YYYY-MM-DD`).
- **Optional fields:** `description` (max 500 chars), `time` (max 20 chars), `account` (default `"General"`), `status` (`"Completed" | "Pending" | "Scheduled"`, default `"Completed"`).
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Expense added successfully",
    "data": {
      "id": "b7c8b8a6-...",
      "userId": "dev-user-1",
      "title": "Grocery Shopping",
      "amount": 1250.5,
      "category": "Food & Dining",
      "description": "Weekly fruits and vegetables",
      "date": "2026-11-15",
      "time": "06:30 PM",
      "account": "UPI Payment",
      "status": "Completed",
      "createdAt": "2026-12-02T05:54:00.000Z",
      "updatedAt": "2026-12-02T05:54:00.000Z"
    }
  }
  ```

### 4. Get All Expenses (with Filtering, Search & Sorting)
- `GET /api/expenses`
- **Query Parameters (all optional):**
  - `category`: Filter by category name
  - `status`: Filter by `Completed`, `Pending`, or `Scheduled`
  - `search`: Case-insensitive search across `title` and `description`
  - `startDate`: Inclusive start date (`YYYY-MM-DD`)
  - `endDate`: Inclusive end date (`YYYY-MM-DD`)
  - `sortBy`: `date` (default) or `amount`
  - `sortOrder`: `desc` (default) or `asc`
- **Example:** `GET /api/expenses?category=Food%20%26%20Dining&startDate=2026-11-01&endDate=2026-11-30&sortBy=amount&sortOrder=asc`
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Expenses retrieved successfully",
    "data": [],
    "meta": {
      "total": 0
    }
  }
  ```

### 5. Filter Expenses by Category
- `GET /api/expenses/category/:category`
- Supports the same optional query parameters (`search`, `startDate`, `endDate`, `status`, `sortBy`, `sortOrder`).

### 6. Get Expense by ID
- `GET /api/expenses/:id`
- Returns `200 OK` with the expense object, or `404 Not Found` if missing or owned by another user.

### 7. Update Expense
- `PUT /api/expenses/:id`
- Accepts any subset of valid updatable fields (`title`, `amount`, `category`, `description`, `date`, `time`, `account`, `status`).
- Returns `200 OK` with the updated expense, `400 Bad Request` on invalid fields, or `404 Not Found` if missing.

### 8. Delete Expense
- `DELETE /api/expenses/:id`
- Returns `200 OK` with the deleted expense, or `404 Not Found` if missing.

---

## PostgreSQL & Supabase Integration Architecture

1. **PostgreSQL Repository (`src/repositories/postgresExpenseRepository.js`):**
   - Extends `ExpenseRepository` (`src/repositories/expenseRepository.js`).
   - Uses parameterized SQL queries (`$1, $2, ...`) scoped by `user_id` on every query.
   - Maps `public.expenses` columns to the camelCase expense shape expected by `ExpenseService`.
   - Activated in `src/app.js` when `STORAGE_DRIVER=postgres`.
2. **Migrations (`src/db/migrate.js` & `src/db/migrations/`):**
   - Idempotent SQL migrations tracked in `public.schema_migrations`.
   - Automatically executed on server startup when `STORAGE_DRIVER=postgres`, or manually via `npm run migrate`.
3. **Supabase Authentication (`src/middleware/authMiddleware.js`):**
   - Verifies `Authorization: Bearer <token>` JWTs using `jose` against the Supabase JWKS endpoint (`${SUPABASE_URL}/auth/v1/.well-known/jwks.json` or `SUPABASE_JWKS_URL`), validating signature, expiration, issuer, audience, and UUID `sub`.
   - Enforced unconditionally when `NODE_ENV=production`.
   - Controllers read `req.user.id` and ignore any `userId` sent in `req.body` or query parameters.
