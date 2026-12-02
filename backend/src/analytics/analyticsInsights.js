import {
  calculateBudgetStatus,
  calculateCategoryBreakdown,
  calculateMonthlyComparison,
  getYearMonth,
  normalizeExpenses,
  round2,
} from './analyticsCalculations.js';

const ESSENTIAL_CATEGORIES = new Set(['Housing', 'Utilities & Others']);

/**
 * E. Smart Spending Insights
 * Analyzes spending patterns to surface actionable insights without
 * fabricating claims when data is empty.
 */
export function generateSmartInsights(
  expenses,
  { monthlyBudget = 0, categoryBudgets = [], referenceDate } = {}
) {
  const validExpenses = normalizeExpenses(expenses);

  if (validExpenses.length === 0) {
    return {
      hasSufficientData: false,
      budgetUtilizationPercentage: 0,
      highestSpendingCategory: null,
      repeatedExpenses: [],
      insights: [],
      message: 'No expense data available yet to generate spending insights.',
    };
  }

  const budgetStatus = calculateBudgetStatus(validExpenses, {
    monthlyBudget,
    categoryBudgets,
    referenceDate,
  });
  const breakdown = calculateCategoryBreakdown(validExpenses, {
    month: budgetStatus.currentMonth,
  });
  const allTimeBreakdown =
    breakdown.categories.length > 0
      ? breakdown
      : calculateCategoryBreakdown(validExpenses);
  const monthlyComparison = calculateMonthlyComparison(validExpenses, {
    referenceDate,
  });

  const insights = [];

  // 1. Highest spending category
  if (allTimeBreakdown.highestSpendingCategory) {
    const top = allTimeBreakdown.highestSpendingCategory;
    insights.push({
      type: 'highest_category',
      severity: 'info',
      category: top.category,
      message: `${top.category} is your highest spending category at ${top.totalAmount} (${top.percentage}% of spending).`,
    });
  }

  // 2. Unusually high spending categories (>40% share when >=2 categories, or over budget)
  if (allTimeBreakdown.categories.length >= 2) {
    for (const cat of allTimeBreakdown.categories) {
      if (cat.percentage >= 40) {
        insights.push({
          type: 'high_concentration',
          severity: 'warning',
          category: cat.category,
          message: `Unusually high concentration: ${cat.category} accounts for ${cat.percentage}% of your total expenses.`,
        });
      }
    }
  }

  for (const exceeded of budgetStatus.exceededCategories) {
    insights.push({
      type: 'category_over_budget',
      severity: 'warning',
      category: exceeded.category,
      message: `${exceeded.category} exceeded its ${exceeded.monthlyCap} budget by ${round2(exceeded.spent - exceeded.monthlyCap)}.`,
    });
  }

  // 3. Monthly comparison insight
  if (monthlyComparison.previousMonthTotal > 0) {
    if (monthlyComparison.trend === 'increased') {
      insights.push({
        type: 'monthly_increase',
        severity: monthlyComparison.percentageChange >= 20 ? 'warning' : 'info',
        message: `Your spending increased by ${monthlyComparison.percentageChange}% (+${monthlyComparison.difference}) compared to ${monthlyComparison.previousMonth}.`,
      });
    } else if (monthlyComparison.trend === 'decreased') {
      insights.push({
        type: 'monthly_decrease',
        severity: 'positive',
        message: `Your spending decreased by ${Math.abs(monthlyComparison.percentageChange)}% (${monthlyComparison.difference}) compared to ${monthlyComparison.previousMonth}.`,
      });
    }
  }

  // 4. Frequent / repeated expenses (same title appearing >= 3 times)
  const titleCounts = new Map();
  for (const exp of validExpenses) {
    const rawTitle = (exp.title || '').trim();
    if (!rawTitle) continue;
    const key = rawTitle.toLowerCase();
    const entry = titleCounts.get(key) ?? {
      title: rawTitle,
      category: exp.category,
      count: 0,
      totalAmount: 0,
    };
    entry.count += 1;
    entry.totalAmount += Number(exp.amount);
    titleCounts.set(key, entry);
  }

  const repeatedExpenses = Array.from(titleCounts.values())
    .filter((item) => item.count >= 3)
    .map((item) => ({
      title: item.title,
      category: item.category,
      occurrences: item.count,
      totalAmount: round2(item.totalAmount),
      averageAmount: round2(item.totalAmount / item.count),
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  for (const rep of repeatedExpenses.slice(0, 3)) {
    insights.push({
      type: 'repeated_expense',
      severity: 'info',
      category: rep.category,
      message: `Repeated expense detected: "${rep.title}" occurred ${rep.occurrences} times totaling ${rep.totalAmount}.`,
    });
  }

  // 5. Potential reduction areas (top non-essential category)
  const discretionaryTop = allTimeBreakdown.categories.find(
    (c) => !ESSENTIAL_CATEGORIES.has(c.category)
  );
  if (discretionaryTop) {
    insights.push({
      type: 'reduction_opportunity',
      severity: 'info',
      category: discretionaryTop.category,
      message: `Potential reduction area: ${discretionaryTop.category} is your largest discretionary expense at ${discretionaryTop.totalAmount}.`,
    });
  }

  // 6. Budget utilization summary
  if (budgetStatus.monthlyBudget > 0) {
    insights.push({
      type: 'budget_utilization',
      severity:
        budgetStatus.utilizationPercentage >= 90
          ? 'warning'
          : budgetStatus.utilizationPercentage >= 75
            ? 'caution'
            : 'info',
      message: `You have utilized ${budgetStatus.utilizationPercentage}% of your ${budgetStatus.monthlyBudget} monthly budget (${getYearMonth(budgetStatus.currentMonth + '-01')}).`,
    });
  }

  return {
    hasSufficientData: true,
    budgetUtilizationPercentage: budgetStatus.utilizationPercentage,
    highestSpendingCategory: allTimeBreakdown.highestSpendingCategory,
    repeatedExpenses,
    insights,
  };
}
