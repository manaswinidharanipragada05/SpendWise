# SpendWise Analytics & Smart Insights Module

Modular analytics engine built on the existing **Node.js + Express.js (ES Modules)** backend (`backend/src/analytics/`).

> **Team Dependency Notice:**  
> - **Expenses:** Reads directly from the existing `ExpenseRepository.findAll(userId)` interface (currently backed by `InMemoryExpenseRepository`; will automatically use PostgreSQL once the Backend & Database Developer swaps in `PostgresExpenseRepository`).  
> - **Budgets:** Uses `defaultBudgetProvider` (aligned with `frontend/supabase/schema.sql` defaults: `monthlyBudget: 35000` and default `category_budgets` caps) until the Backend & Database Developer exposes a PostgreSQL budget repository/provider.

---

## API Endpoints

Base path: `/api/analytics` (all endpoints pass through `requireAuth` and are scoped to `req.user.id`).

### 1. `GET /api/analytics/summary`
Optional query params: `referenceDate` (`YYYY-MM-DD`), `monthlyBudget` (number).

```json
{
  "success": true,
  "message": "Spending summary retrieved successfully",
  "data": {
    "referenceDate": "2026-11-18",
    "currentMonth": "2026-11",
    "totalSpending": 12000,
    "dailySpending": 2500,
    "weeklySpending": 8000,
    "monthlySpending": 8000,
    "monthlyBudget": 10000,
    "remainingBudget": 2000,
    "isOverBudget": false,
    "budgetUtilizationPercentage": 80,
    "transactionCount": 3
  }
}
```

### 2. `GET /api/analytics/category-wise`
Optional query params: `month` (`YYYY-MM`).

```json
{
  "success": true,
  "message": "Category-wise analytics retrieved successfully",
  "data": {
    "totalSpending": 8000,
    "categoryCount": 2,
    "highestSpendingCategory": {
      "category": "Shopping",
      "totalAmount": 5500,
      "percentage": 68.75,
      "transactionCount": 1
    },
    "categories": [
      { "category": "Shopping", "totalAmount": 5500, "percentage": 68.75, "transactionCount": 1 },
      { "category": "Food & Dining", "totalAmount": 2500, "percentage": 31.25, "transactionCount": 1 }
    ],
    "charts": {
      "pie": [
        { "label": "Shopping", "value": 5500, "percentage": 68.75 },
        { "label": "Food & Dining", "value": 2500, "percentage": 31.25 }
      ],
      "bar": [
        { "category": "Shopping", "amount": 5500, "count": 1 },
        { "category": "Food & Dining", "amount": 2500, "count": 1 }
      ]
    }
  }
}
```

### 3. `GET /api/analytics/monthly-comparison`
Optional query params: `referenceDate` (`YYYY-MM-DD`).

```json
{
  "success": true,
  "message": "Monthly comparison retrieved successfully",
  "data": {
    "currentMonth": "2026-11",
    "previousMonth": "2026-10",
    "currentMonthTotal": 8000,
    "previousMonthTotal": 4000,
    "currentMonthCount": 2,
    "previousMonthCount": 1,
    "difference": 4000,
    "percentageChange": 100,
    "trend": "increased",
    "chartData": [
      { "month": "2026-10", "label": "Previous Month", "total": 4000 },
      { "month": "2026-11", "label": "Current Month", "total": 8000 }
    ]
  }
}
```

### 4. `GET /api/analytics/budget-status`
Optional query params: `referenceDate` (`YYYY-MM-DD`), `monthlyBudget` (number).  
Generates threshold warnings at `75%`, `90%`, `100%`, and `exceeded`, plus per-category budget overages.

### 5. `GET /api/analytics/smart-insights`
Optional query params: `referenceDate` (`YYYY-MM-DD`), `monthlyBudget` (number).  
Surfaces highest spending category, high-concentration categories (`>= 40%`), category budget overages, month-over-month changes, repeated expenses (`>= 3` occurrences), potential reduction areas, and budget utilization.

### 6. `GET /api/analytics/saving-suggestions`
Optional query params: `referenceDate` (`YYYY-MM-DD`), `monthlyBudget` (number).  
Recommends category-wise monthly limits and potential monthly savings. Returns `hasSufficientData: false` with empty lists when fewer than 2 expenses exist.

---

## Integration Instructions

- **Backend / Database Team:** Pass a `budgetProvider` implementing `async getBudgetForUser(userId) => { monthlyBudget, categoryBudgets }` into `createApp({ expenseRepository, budgetProvider })` in `backend/src/app.js` once `profiles` and `category_budgets` are queried from PostgreSQL.
- **Frontend Team:** Fetch `/api/analytics/*` endpoints with the user's auth token (and optional `referenceDate` / `month` query parameters) and bind `data.charts.pie`, `data.charts.bar`, `data.warnings`, `data.insights`, and `data.suggestions` directly to the dashboard and analytics views.
