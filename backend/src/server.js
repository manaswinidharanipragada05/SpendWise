import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(
    `SpendWise Expense Management API listening on http://localhost:${env.port} (${env.nodeEnv})`
  );
  console.log(
    'Storage: TEMPORARY in-memory repository (data resets when the server restarts).'
  );
});
