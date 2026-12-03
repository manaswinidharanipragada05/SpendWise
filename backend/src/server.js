import { createApp } from './app.js';
import { env } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { createPool, verifyDatabaseConnection } from './db/pool.js';

async function startServer() {
  let pool = null;

  if (env.storageDriver === 'postgres') {
    pool = createPool(env.databaseUrl);
    await verifyDatabaseConnection(pool);
    const applied = await runMigrations(pool);
    if (applied.length > 0) {
      console.log(`Applied database migrations: ${applied.join(', ')}`);
    }
  }

  const app = createApp({ pool });

  const server = app.listen(env.port, () => {
    console.log(
      `SpendWise Expense Management API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
    if (env.storageDriver === 'postgres') {
      console.log('Storage: PostgreSQL (persistent).');
    } else {
      console.log(
        'Storage: TEMPORARY in-memory repository (data resets when the server restarts).'
      );
    }
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      if (pool) {
        await pool.end();
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start SpendWise backend:', err.message);
  process.exit(1);
});
