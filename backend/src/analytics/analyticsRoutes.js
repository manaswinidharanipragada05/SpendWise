import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';

export function createAnalyticsRouter(analyticsController) {
  const router = Router();

  router.use(requireAuth);

  router.get('/summary', analyticsController.getSummary);
  router.get('/category-wise', analyticsController.getCategoryWise);
  router.get('/monthly-comparison', analyticsController.getMonthlyComparison);
  router.get('/budget-status', analyticsController.getBudgetStatus);
  router.get('/smart-insights', analyticsController.getSmartInsights);
  router.get('/saving-suggestions', analyticsController.getSavingSuggestions);

  return router;
}
