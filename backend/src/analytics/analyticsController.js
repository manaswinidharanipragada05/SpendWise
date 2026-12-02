import { sendSuccess } from '../utils/apiResponse.js';

export function createAnalyticsController(analyticsService) {
  return {
    async getSummary(req, res, next) {
      try {
        const data = await analyticsService.getSummary(req.user.id, req.query);
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Spending summary retrieved successfully',
          data,
        });
      } catch (err) {
        return next(err);
      }
    },

    async getCategoryWise(req, res, next) {
      try {
        const data = await analyticsService.getCategoryWise(
          req.user.id,
          req.query
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Category-wise analytics retrieved successfully',
          data,
        });
      } catch (err) {
        return next(err);
      }
    },

    async getMonthlyComparison(req, res, next) {
      try {
        const data = await analyticsService.getMonthlyComparison(
          req.user.id,
          req.query
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Monthly comparison retrieved successfully',
          data,
        });
      } catch (err) {
        return next(err);
      }
    },

    async getBudgetStatus(req, res, next) {
      try {
        const data = await analyticsService.getBudgetStatus(
          req.user.id,
          req.query
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Budget status retrieved successfully',
          data,
        });
      } catch (err) {
        return next(err);
      }
    },

    async getSmartInsights(req, res, next) {
      try {
        const data = await analyticsService.getSmartInsights(
          req.user.id,
          req.query
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Smart spending insights generated successfully',
          data,
        });
      } catch (err) {
        return next(err);
      }
    },

    async getSavingSuggestions(req, res, next) {
      try {
        const data = await analyticsService.getSavingSuggestions(
          req.user.id,
          req.query
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Saving suggestions generated successfully',
          data,
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}
