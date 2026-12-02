# SpendWise Backend – Expense Management Module

REST API module for **Expense Management** in the SpendWise application, built with Node.js, Express.js, and ES Modules (`import`/`export`).

> **Temporary Storage Notice:**  
> Because the PostgreSQL database and connection are not yet finalized, this module currently uses an **in-memory repository** (`src/repositories/inMemoryExpenseRepository.js`). **All stored expenses reset when the server restarts.**  
> All data access is isolated behind the `ExpenseRepository` interface so PostgreSQL can be integrated later without rewriting controllers or services.

---

## Setup & Running

```bash
cd backend
cp .env.example .env   # optional; defaults work in development
npm install
npm run dev            # starts with file watching on http://localhost:5000
```

Run automated tests:

```bash
npm test
```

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

## PostgreSQL & Supabase Auth Integration Guide (For Database Developer)

1. **PostgreSQL Repository:**
   - Create `src/repositories/postgresExpenseRepository.js` extending `ExpenseRepository` (`src/repositories/expenseRepository.js`).
   - Implement `create(userId, expenseData)`, `findAll(userId, filters)`, `findById(userId, expenseId)`, `update(userId, expenseId, updateData)`, and `delete(userId, expenseId)` using parameterized SQL queries (`$1, $2, ...`) scoped by `user_id = $userId`.
   - Map PostgreSQL row columns to the camelCase expense shape expected by `ExpenseService`.
   - Wire `PostgresExpenseRepository` in `src/app.js` when `env.storageDriver === 'postgres'`.
2. **Supabase Authentication:**
   - Update `requireAuth` in `src/middleware/authMiddleware.js` to verify the `Authorization: Bearer <token>` JWT via Supabase Auth or `SUPABASE_JWT_SECRET`, and set `req.user = { id: decoded.sub, isAuthenticated: true }`.
   - Controllers already read `req.user.id` and ignore any `userId` sent in `req.body`.
