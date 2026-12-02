import {
  calculateBudgetStatus,
  calculateCategoryBreakdown,
  getYearMonth,
  normalizeExpenses,
  round2,
} from './analyticsCalculations.js';

const MINIMUM_EXPENSES_FOR_SUGGESTIONS = 2;
const DISCRETIONARY_CATEGORIES = new Set([
  'Food & Dining',
  'Shopping',
  'Entertainment',
  'Transportation',
]);

/**
 * F. Smart Saving Suggestions
 * Generates personalized saving recommendations and historical category limits.
 * Returns an explicit insufficient-data response when history is too sparse.
 */
export function generateSavingSuggestions(
  expenses,
  { monthlyBudget = 0, categoryBudgets = [], referenceDate } = {}
) {
  const validExpenses = normalizeExpenses(expenses);

  if (validExpenses.length < MINIMUM_EXPENSES_FOR_SUGGESTIONS) {
    return {
      hasSufficientData: false,
      minimumRequiredExpenses: MINIMUM_EXPENSES_FOR_SUGGESTIONS,
      currentExpenseCount: validExpenses.length,
      estimatedMonthlySavings: 0,
      recommendedCategoryLimits: [],
      suggestions: [],
      message: `Insufficient expense data to generate personalized saving suggestions (at least ${MINIMUM_EXPENSES_FOR_SUGGESTIONS} expenses required).`,
    };
  }

  const distinctMonths = new Set(validExpenses.map((e) => getYearMonth(e.date)));
  const monthCount = Math.max(1, distinctMonths.size);

  const breakdown = calculateCategoryBreakdown(validExpenses);
  const budgetStatus = calculateBudgetStatus(validExpenses, {
    monthlyBudget,
    categoryBudgets,
    referenceDate,
  });

  const recommendedCategoryLimits = [];
  const suggestions = [];
  let estimatedMonthlySavings = 0;

  for (const cat of breakdown.categories) {
    const monthlyAvg = round2(cat.totalAmount / monthCount);
    const isDiscretionary = DISCRETIONARY_CATEGORIES.has(cat.category);
    const reductionRate = isDiscretionary ? 0.15 : 0.05;
    const recommendedLimit = round2(monthlyAvg * (1 - reductionRate));
    const potentialSaving = round2(monthlyAvg - recommendedLimit);

    recommendedCategoryLimits.push({
      category: cat.category,
      historicalMonthlyAverage: monthlyAvg,
      recommendedMonthlyLimit: recommendedLimit,
      potentialMonthlySaving: potentialSaving,
    });

    if (isDiscretionary && potentialSaving > 0) {
      estimatedMonthlySavings += potentialSaving;
      suggestions.push({
        type: 'category_limit',
        category: cat.category,
        potentialSaving,
        message: `Reducing ${cat.category} spending by 15% (to ~${recommendedLimit}/month from ${monthlyAvg}/month) could save ${potentialSaving} monthly.`,
      });
    }
  }

  for (const exceeded of budgetStatus.exceededCategories) {
    const overage = round2(exceeded.spent - exceeded.monthlyCap);
    suggestions.push({
      type: 'budget_realignment',
      category: exceeded.category,
      potentialSaving: overage,
      message: `Trimming ${exceeded.category} back within its ${exceeded.monthlyCap} cap would recover ${overage} this month.`,
    });
  }

  if (
    budgetStatus.monthlyBudget > 0 &&
    budgetStatus.utilizationPercentage >= 90
  ) {
    suggestions.push({
      type: 'budget_pacing',
      potentialSaving: 0,
      message: `Your monthly budget is ${budgetStatus.utilizationPercentage}% utilized; consider pausing non-essential purchases for the rest of ${budgetStatus.currentMonth}.`,
    });
  }

  return {
    hasSufficientData: true,
    monthsAnalyzed: monthCount,
    estimatedMonthlySavings: round2(estimatedMonthlySavings),
    recommendedCategoryLimits,
    suggestions,
  };
}
