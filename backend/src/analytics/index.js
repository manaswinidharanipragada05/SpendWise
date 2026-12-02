import { createAnalyticsController } from './analyticsController.js';
import { createAnalyticsRouter } from './analyticsRoutes.js';
import { AnalyticsService, defaultBudgetProvider } from './analyticsService.js';

export function createAnalyticsModule({
  expenseRepository,
  budgetProvider = defaultBudgetProvider,
}) {
  const analyticsService = new AnalyticsService(
    expenseRepository,
    budgetProvider
  );
  const analyticsController = createAnalyticsController(analyticsService);
  return createAnalyticsRouter(analyticsController);
}

export * from './analyticsCalculations.js';
export * from './analyticsInsights.js';
export * from './analyticsSuggestions.js';
export { AnalyticsService, defaultBudgetProvider } from './analyticsService.js';
