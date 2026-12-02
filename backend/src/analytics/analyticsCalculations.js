import { AppError } from '../utils/appError.js';
import { isValidDateString } from '../middleware/validateExpense.js';

/**
 * Rounds a number to 2 decimal places cleanly.
 */
export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Resolves a reference date string (YYYY-MM-DD), defaulting to today's UTC date.
 */
export function resolveReferenceDate(referenceDate) {
  if (referenceDate === undefined || referenceDate === null || referenceDate === '') {
    return new Date().toISOString().slice(0, 10);
  }
  if (!isValidDateString(referenceDate)) {
    throw new AppError('Invalid referenceDate. Expected YYYY-MM-DD format', 400);
  }
  return referenceDate.trim();
}

/**
 * Returns the YYYY-MM prefix for a YYYY-MM-DD date string.
 */
export function getYearMonth(dateStr) {
  return dateStr.slice(0, 7);
}

/**
 * Returns the previous calendar month in YYYY-MM format.
 */
export function getPreviousYearMonth(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  const prev = new Date(Date.UTC(year, month - 2, 1));
  return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Returns the inclusive [startDate, endDate] for the 7-day rolling window
 * ending on `referenceDate` (YYYY-MM-DD).
 */
export function getRollingWeekRange(referenceDate) {
  const [y, m, d] = referenceDate.split('-').map(Number);
  const end = new Date(Date.UTC(y, m - 1, d));
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - 6);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: referenceDate,
  };
}

/**
 * Safely filters to valid numeric expense records.
 */
export function normalizeExpenses(expenses = []) {
  if (!Array.isArray(expenses)) return [];
  return expenses.filter(
    (item) =>
      item &&
      typeof item.date === 'string' &&
      Number.isFinite(Number(item.amount)) &&
      Number(item.amount) > 0
  );
}

/**
 * A. Total Spending Analysis
 * Calculates total, daily, weekly (last 7 days), and monthly spending,
 * plus remaining monthly budget.
 */
export function calculateSpendingSummary(
  expenses,
  { monthlyBudget = 0, referenceDate } = {}
) {
  const refDate = resolveReferenceDate(referenceDate);
  const currentMonth = getYearMonth(refDate);
  const { startDate: weekStart, endDate: weekEnd } = getRollingWeekRange(refDate);
  const validExpenses = normalizeExpenses(expenses);

  let totalSpending = 0;
  let dailySpending = 0;
  let weeklySpending = 0;
  let monthlySpending = 0;

  for (const exp of validExpenses) {
    const amount = Number(exp.amount);
    totalSpending += amount;

    if (exp.date === refDate) {
      dailySpending += amount;
    }
    if (exp.date >= weekStart && exp.date <= weekEnd) {
      weeklySpending += amount;
    }
    if (getYearMonth(exp.date) === currentMonth) {
      monthlySpending += amount;
    }
  }

  const budget = Math.max(0, Number(monthlyBudget) || 0);
  const remainingBudget = round2(budget - monthlySpending);
  const budgetUtilizationPercentage =
    budget > 0 ? round2((monthlySpending / budget) * 100) : 0;

  return {
    referenceDate: refDate,
    currentMonth,
    totalSpending: round2(totalSpending),
    dailySpending: round2(dailySpending),
    weeklySpending: round2(weeklySpending),
    monthlySpending: round2(monthlySpending),
    monthlyBudget: round2(budget),
    remainingBudget,
    isOverBudget: budget > 0 && monthlySpending > budget,
    budgetUtilizationPercentage,
    transactionCount: validExpenses.length,
  };
}

/**
 * B. Category-wise Expense Analysis
 * Aggregates spending by category, calculates percentages, identifies the
 * highest-spending category, and formats chart-friendly datasets.
 */
export function calculateCategoryBreakdown(expenses, { month } = {}) {
  let validExpenses = normalizeExpenses(expenses);
  if (month) {
    validExpenses = validExpenses.filter((e) => getYearMonth(e.date) === month);
  }

  const totalsMap = new Map();
  let totalSpending = 0;

  for (const exp of validExpenses) {
    const category = exp.category || 'Utilities & Others';
    const amount = Number(exp.amount);
    totalSpending += amount;

    const current = totalsMap.get(category) ?? { total: 0, count: 0 };
    current.total += amount;
    current.count += 1;
    totalsMap.set(category, current);
  }

  const categories = Array.from(totalsMap.entries())
    .map(([category, stats]) => {
      const amount = round2(stats.total);
      const percentage =
        totalSpending > 0 ? round2((stats.total / totalSpending) * 100) : 0;
      return {
        category,
        totalAmount: amount,
        percentage,
        transactionCount: stats.count,
      };
    })
    .sort((a, b) => b.totalAmount - a.totalAmount);

  const highestCategory = categories.length > 0 ? categories[0] : null;

  return {
    totalSpending: round2(totalSpending),
    categoryCount: categories.length,
    highestSpendingCategory: highestCategory,
    categories,
    charts: {
      pie: categories.map((c) => ({
        label: c.category,
        value: c.totalAmount,
        percentage: c.percentage,
      })),
      bar: categories.map((c) => ({
        category: c.category,
        amount: c.totalAmount,
        count: c.transactionCount,
      })),
    },
  };
}

/**
 * C. Monthly Expense Comparison
 * Compares current-month spending against previous-month spending,
 * returning absolute difference, percentage change, and trend direction.
 */
export function calculateMonthlyComparison(expenses, { referenceDate } = {}) {
  const refDate = resolveReferenceDate(referenceDate);
  const currentMonth = getYearMonth(refDate);
  const previousMonth = getPreviousYearMonth(currentMonth);
  const validExpenses = normalizeExpenses(expenses);

  let currentMonthTotal = 0;
  let previousMonthTotal = 0;
  let currentMonthCount = 0;
  let previousMonthCount = 0;

  for (const exp of validExpenses) {
    const ym = getYearMonth(exp.date);
    const amount = Number(exp.amount);
    if (ym === currentMonth) {
      currentMonthTotal += amount;
      currentMonthCount += 1;
    } else if (ym === previousMonth) {
      previousMonthTotal += amount;
      previousMonthCount += 1;
    }
  }

  currentMonthTotal = round2(currentMonthTotal);
  previousMonthTotal = round2(previousMonthTotal);
  const difference = round2(currentMonthTotal - previousMonthTotal);

  let trend = 'unchanged';
  if (difference > 0) trend = 'increased';
  else if (difference < 0) trend = 'decreased';

  let percentageChange = null;
  if (previousMonthTotal > 0) {
    percentageChange = round2((difference / previousMonthTotal) * 100);
  } else if (currentMonthTotal === 0) {
    percentageChange = 0;
  }

  return {
    currentMonth,
    previousMonth,
    currentMonthTotal,
    previousMonthTotal,
    currentMonthCount,
    previousMonthCount,
    difference,
    percentageChange,
    trend,
    chartData: [
      { month: previousMonth, label: 'Previous Month', total: previousMonthTotal },
      { month: currentMonth, label: 'Current Month', total: currentMonthTotal },
    ],
  };
}

/**
 * D. Budget Warnings & Status
 * Evaluates overall monthly budget thresholds (75%, 90%, 100%) and
 * identifies categories exceeding their allocated monthly caps.
 */
export function calculateBudgetStatus(
  expenses,
  { monthlyBudget = 0, categoryBudgets = [], referenceDate } = {}
) {
  const refDate = resolveReferenceDate(referenceDate);
  const currentMonth = getYearMonth(refDate);
  const validExpenses = normalizeExpenses(expenses).filter(
    (e) => getYearMonth(e.date) === currentMonth
  );

  const monthlySpending = round2(
    validExpenses.reduce((sum, e) => sum + Number(e.amount), 0)
  );
  const budget = Math.max(0, Number(monthlyBudget) || 0);
  const remainingBudget = round2(budget - monthlySpending);
  const utilizationPercentage =
    budget > 0 ? round2((monthlySpending / budget) * 100) : 0;

  const warnings = [];
  let alertLevel = 'normal';

  if (budget > 0) {
    if (utilizationPercentage > 100) {
      alertLevel = 'exceeded';
      warnings.push({
        level: 'exceeded',
        threshold: 100,
        message: `Monthly budget exceeded! You have spent ${utilizationPercentage}% of your ${round2(budget)} budget.`,
      });
    } else if (utilizationPercentage === 100) {
      alertLevel = '100';
      warnings.push({
        level: '100',
        threshold: 100,
        message: 'You have reached 100% of your monthly budget.',
      });
    } else if (utilizationPercentage >= 90) {
      alertLevel = '90';
      warnings.push({
        level: '90',
        threshold: 90,
        message: `Warning: You have used ${utilizationPercentage}% of your monthly budget (90% threshold reached).`,
      });
    } else if (utilizationPercentage >= 75) {
      alertLevel = '75';
      warnings.push({
        level: '75',
        threshold: 75,
        message: `Heads up: You have used ${utilizationPercentage}% of your monthly budget (75% threshold reached).`,
      });
    }
  }

  // Category-level budget checks
  const spentByCategory = new Map();
  for (const exp of validExpenses) {
    const cat = exp.category || 'Utilities & Others';
    spentByCategory.set(cat, (spentByCategory.get(cat) ?? 0) + Number(exp.amount));
  }

  const categoryStatus = [];
  const exceededCategories = [];

  for (const capEntry of categoryBudgets) {
    const cap = Math.max(0, Number(capEntry.monthlyCap) || 0);
    const spent = round2(spentByCategory.get(capEntry.category) ?? 0);
    const remaining = round2(cap - spent);
    const pct = cap > 0 ? round2((spent / cap) * 100) : 0;
    const isExceeded = cap > 0 && spent > cap;

    const item = {
      category: capEntry.category,
      monthlyCap: round2(cap),
      spent,
      remaining,
      utilizationPercentage: pct,
      isExceeded,
    };

    categoryStatus.push(item);

    if (isExceeded) {
      exceededCategories.push(item);
      warnings.push({
        level: 'category_exceeded',
        category: capEntry.category,
        message: `${capEntry.category} spending (${spent}) exceeded its allocated budget of ${round2(cap)}.`,
      });
    }
  }

  return {
    currentMonth,
    monthlyBudget: round2(budget),
    monthlySpending,
    remainingBudget,
    utilizationPercentage,
    alertLevel,
    warnings,
    exceededCategories,
    categoryStatus,
  };
}
