import { sendSuccess } from '../utils/apiResponse.js';

/**
 * Factory creating HTTP handlers bound to an ExpenseService instance.
 * Controllers delegate all business and storage logic to the service layer
 * and always read the user identity from `req.user.id`.
 */
export function createExpenseController(expenseService) {
  return {
    getCategories(_req, res, next) {
      try {
        const categories = expenseService.getCategories();
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Expense categories retrieved successfully',
          data: categories,
        });
      } catch (err) {
        return next(err);
      }
    },

    async createExpense(req, res, next) {
      try {
        const expense = await expenseService.createExpense(
          req.user.id,
          req.validatedExpense
        );
        return sendSuccess(res, {
          statusCode: 201,
          message: 'Expense added successfully',
          data: expense,
        });
      } catch (err) {
        return next(err);
      }
    },

    async getExpenses(req, res, next) {
      try {
        const { expenses, total } = await expenseService.getExpenses(
          req.user.id,
          req.query
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Expenses retrieved successfully',
          data: expenses,
          meta: { total },
        });
      } catch (err) {
        return next(err);
      }
    },

    async getExpensesByCategory(req, res, next) {
      try {
        const { expenses, total } = await expenseService.getExpensesByCategory(
          req.user.id,
          req.params.category,
          req.query
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Expenses filtered by category retrieved successfully',
          data: expenses,
          meta: { total },
        });
      } catch (err) {
        return next(err);
      }
    },

    async getExpenseById(req, res, next) {
      try {
        const expense = await expenseService.getExpenseById(
          req.user.id,
          req.params.id
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Expense retrieved successfully',
          data: expense,
        });
      } catch (err) {
        return next(err);
      }
    },

    async updateExpense(req, res, next) {
      try {
        const expense = await expenseService.updateExpense(
          req.user.id,
          req.params.id,
          req.validatedExpense
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Expense updated successfully',
          data: expense,
        });
      } catch (err) {
        return next(err);
      }
    },

    async deleteExpense(req, res, next) {
      try {
        const deleted = await expenseService.deleteExpense(
          req.user.id,
          req.params.id
        );
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Expense deleted successfully',
          data: deleted,
        });
      } catch (err) {
        return next(err);
      }
    },
  };
}
