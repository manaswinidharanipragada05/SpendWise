import cors from 'cors';
import express from 'express';
import { createAnalyticsModule } from './analytics/index.js';
import { env } from './config/env.js';
import { createExpenseController } from './controllers/expenseController.js';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorMiddleware.js';
import { InMemoryExpenseRepository } from './repositories/inMemoryExpenseRepository.js';
import { createExpenseRouter } from './routes/expenseRoutes.js';
import { ExpenseService } from './services/expenseService.js';
import { sendSuccess } from './utils/apiResponse.js';

export function createApp({ expenseRepository, budgetProvider } = {}) {
  const app = express();

  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    return sendSuccess(res, {
      statusCode: 200,
      message: 'SpendWise Expense Management API is running',
      data: {
        module: 'expense-management',
        storage: 'in-memory (temporary - resets on server restart)',
      },
    });
  });

  // Swap InMemoryExpenseRepository with PostgresExpenseRepository when ready.
  const repository = expenseRepository ?? new InMemoryExpenseRepository();
  const expenseService = new ExpenseService(repository);
  const expenseController = createExpenseController(expenseService);

  app.use('/api/expenses', createExpenseRouter(expenseController));
  app.use(
    '/api/analytics',
    createAnalyticsModule({ expenseRepository: repository, budgetProvider })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
