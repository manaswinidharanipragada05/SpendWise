import cors from 'cors';
import express from 'express';
import { createAnalyticsModule } from './analytics/index.js';
import { env } from './config/env.js';
import { createExpenseController } from './controllers/expenseController.js';
import { createPool } from './db/pool.js';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorMiddleware.js';
import { InMemoryExpenseRepository } from './repositories/inMemoryExpenseRepository.js';
import { PostgresBudgetProvider } from './repositories/postgresBudgetProvider.js';
import { PostgresExpenseRepository } from './repositories/postgresExpenseRepository.js';
import { createExpenseRouter } from './routes/expenseRoutes.js';
import { ExpenseService } from './services/expenseService.js';
import { sendSuccess } from './utils/apiResponse.js';

function resolveStorageConfiguration({
  expenseRepository,
  budgetProvider,
  pool,
  storageDriver,
}) {
  if (expenseRepository) {
    const isPostgres = expenseRepository instanceof PostgresExpenseRepository;
    return {
      activeDriver: isPostgres ? 'postgres' : 'memory',
      repository: expenseRepository,
      activeBudgetProvider: budgetProvider,
    };
  }

  const driver = (storageDriver ?? env.storageDriver).trim().toLowerCase();

  if (driver === 'postgres') {
    const activePool = pool ?? createPool(env.databaseUrl);
    return {
      activeDriver: 'postgres',
      repository: new PostgresExpenseRepository(activePool),
      activeBudgetProvider:
        budgetProvider ?? new PostgresBudgetProvider(activePool),
    };
  }

  if (driver === 'memory') {
    return {
      activeDriver: 'memory',
      repository: new InMemoryExpenseRepository(),
      activeBudgetProvider: budgetProvider,
    };
  }

  throw new Error(
    `Unsupported STORAGE_DRIVER "${driver}". Expected "postgres" or "memory".`
  );
}

export function createApp({
  expenseRepository,
  budgetProvider,
  pool,
  storageDriver,
} = {}) {
  const app = express();

  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  const { activeDriver, repository, activeBudgetProvider } =
    resolveStorageConfiguration({
      expenseRepository,
      budgetProvider,
      pool,
      storageDriver,
    });

  app.get('/api/health', async (_req, res) => {
    if (activeDriver === 'postgres') {
      try {
        await repository.healthCheck();
        return sendSuccess(res, {
          statusCode: 200,
          message: 'SpendWise Expense Management API is running',
          data: {
            module: 'expense-management',
            storage: 'postgresql (persistent)',
            storageDriver: 'postgres',
            database: 'connected',
          },
        });
      } catch {
        return res.status(503).json({
          success: false,
          message: 'SpendWise Expense Management API database connection failed',
          data: {
            module: 'expense-management',
            storage: 'postgresql (disconnected)',
            storageDriver: 'postgres',
            database: 'disconnected',
          },
        });
      }
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'SpendWise Expense Management API is running',
      data: {
        module: 'expense-management',
        storage: 'in-memory (temporary - resets on server restart)',
        storageDriver: 'memory',
      },
    });
  });

  const expenseService = new ExpenseService(repository);
  const expenseController = createExpenseController(expenseService);

  app.use('/api/expenses', createExpenseRouter(expenseController));
  app.use(
    '/api/analytics',
    createAnalyticsModule({
      expenseRepository: repository,
      budgetProvider: activeBudgetProvider,
    })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
