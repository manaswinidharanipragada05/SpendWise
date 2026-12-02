import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  validateCreateExpense,
  validateUpdateExpense,
} from '../middleware/validateExpense.js';

export function createExpenseRouter(expenseController) {
  const router = Router();

  // All expense routes pass through the auth integration middleware.
  router.use(requireAuth);

  // Static/specific routes must be registered before `/:id`.
  router.get('/categories', expenseController.getCategories);
  router.get('/category/:category', expenseController.getExpensesByCategory);

  router.post('/', validateCreateExpense, expenseController.createExpense);
  router.get('/', expenseController.getExpenses);
  router.get('/:id', expenseController.getExpenseById);
  router.put('/:id', validateUpdateExpense, expenseController.updateExpense);
  router.delete('/:id', expenseController.deleteExpense);

  return router;
}
