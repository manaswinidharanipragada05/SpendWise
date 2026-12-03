import { defaultBudgetProvider } from '../analytics/analyticsService.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * PostgreSQL budget provider backed by Supabase's `profiles` and
 * `category_budgets` tables. Falls back to `defaultBudgetProvider` when
 * `userId` is not a Supabase UUID or when no rows exist for the user.
 */
export class PostgresBudgetProvider {
  constructor(pool) {
    if (!pool) {
      throw new Error('PostgresBudgetProvider requires a pg Pool instance');
    }
    this.pool = pool;
  }

  async getBudgetForUser(userId) {
    const fallback = await defaultBudgetProvider.getBudgetForUser(userId);
    if (!UUID_REGEX.test(String(userId))) {
      return fallback;
    }

    try {
      const [profileRes, categoryRes] = await Promise.all([
        this.pool.query(
          'SELECT monthly_budget FROM public.profiles WHERE id = $1 LIMIT 1',
          [userId]
        ),
        this.pool.query(
          'SELECT category, monthly_cap FROM public.category_budgets WHERE user_id = $1',
          [userId]
        ),
      ]);

      const monthlyBudget =
        profileRes.rows[0]?.monthly_budget !== undefined
          ? Number(profileRes.rows[0].monthly_budget)
          : fallback.monthlyBudget;

      const categoryBudgets =
        categoryRes.rows.length > 0
          ? categoryRes.rows.map((row) => ({
              category: row.category,
              monthlyCap: Number(row.monthly_cap),
            }))
          : fallback.categoryBudgets;

      return { monthlyBudget, categoryBudgets };
    } catch {
      return fallback;
    }
  }
}
