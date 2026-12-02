import {
  calculateBudgetStatus,
  calculateCategoryBreakdown,
  calculateMonthlyComparison,
  calculateSpendingSummary,
} from './analyticsCalculations.js';
import { generateSmartInsights } from './analyticsInsights.js';
import { generateSavingSuggestions } from './analyticsSuggestions.js';
import { AppError } from '../utils/appError.js';

/**
 * Temporary default budget provider aligned with `frontend/supabase/schema.sql`
 * defaults until the Backend & Database Developer integrates the `profiles`
 * and `category_budgets` PostgreSQL repositories.
 */
export const defaultBudgetProvider = {
  async getBudgetForUser(_userId) {
    return {
      monthlyBudget: 35000,
      categoryBudgets: [
        { category: 'Housing', monthlyCap: 12000 },
        { category: 'Food & Dining', monthlyCap: 8000 },
        { category: 'Shopping', monthlyCap: 4000 },
        { category: 'Utilities & Others', monthlyCap: 5000 },
        { category: 'Transportation', monthlyCap: 3500 },
        { category: 'Entertainment', monthlyCap: 3000 },
        { category: 'Health & Fitness', monthlyCap: 15000 },
      ],
    };
  },
};

export class AnalyticsService {
  constructor(expenseRepository, budgetProvider = defaultBudgetProvider) {
    if (!expenseRepository) {
      throw new Error('AnalyticsService requires an expenseRepository instance');
    }
    this.expenseRepository = expenseRepository;
    this.budgetProvider = budgetProvider;
  }

  async #loadUserContext(userId, query = {}) {
    const [{ expenses }, budgetConfig] = await Promise.all([
      this.expenseRepository.findAll(userId, {}),
      this.budgetProvider.getBudgetForUser(userId),
    ]);

    let monthlyBudget = budgetConfig?.monthlyBudget ?? 0;
    if (query.monthlyBudget !== undefined && query.monthlyBudget !== '') {
      const parsed = Number(query.monthlyBudget);
      if (!Number.isFinite(parsed) || parsed < 0) {
        throw new AppError(
          'Invalid monthlyBudget query parameter. Expected a non-negative number',
          400
        );
      }
      monthlyBudget = parsed;
    }

    return {
      expenses,
      monthlyBudget,
      categoryBudgets: budgetConfig?.categoryBudgets ?? [],
      referenceDate: query.referenceDate,
      month: query.month,
    };
  }

  async getSummary(userId, query = {}) {
    const { expenses, monthlyBudget, referenceDate } =
      await this.#loadUserContext(userId, query);
    return calculateSpendingSummary(expenses, { monthlyBudget, referenceDate });
  }

  async getCategoryWise(userId, query = {}) {
    const { expenses, month } = await this.#loadUserContext(userId, query);
    if (month !== undefined && month !== '' && !/^\d{4}-\d{2}$/.test(month)) {
      throw new AppError('Invalid month. Expected YYYY-MM format', 400);
    }
    return calculateCategoryBreakdown(expenses, {
      month: month || undefined,
    });
  }

  async getMonthlyComparison(userId, query = {}) {
    const { expenses, referenceDate } = await this.#loadUserContext(
      userId,
      query
    );
    return calculateMonthlyComparison(expenses, { referenceDate });
  }

  async getBudgetStatus(userId, query = {}) {
    const { expenses, monthlyBudget, categoryBudgets, referenceDate } =
      await this.#loadUserContext(userId, query);
    return calculateBudgetStatus(expenses, {
      monthlyBudget,
      categoryBudgets,
      referenceDate,
    });
  }

  async getSmartInsights(userId, query = {}) {
    const { expenses, monthlyBudget, categoryBudgets, referenceDate } =
      await this.#loadUserContext(userId, query);
    return generateSmartInsights(expenses, {
      monthlyBudget,
      categoryBudgets,
      referenceDate,
    });
  }

  async getSavingSuggestions(userId, query = {}) {
    const { expenses, monthlyBudget, categoryBudgets, referenceDate } =
      await this.#loadUserContext(userId, query);
    return generateSavingSuggestions(expenses, {
      monthlyBudget,
      categoryBudgets,
      referenceDate,
    });
  }
}
