import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { runMigrations } from '../src/db/migrate.js';
import { createPool, verifyDatabaseConnection } from '../src/db/pool.js';
import { PostgresExpenseRepository } from '../src/repositories/postgresExpenseRepository.js';

describe('Storage Driver & Health Check Reporting', () => {
  it('reports memory storage driver when STORAGE_DRIVER is memory', async () => {
    const app = createApp({ storageDriver: 'memory' });
    const res = await request(app).get('/api/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.storageDriver, 'memory');
    assert.match(res.body.data.storage, /in-memory/i);
  });

  it('reports 503 disconnected when postgres healthCheck fails', async () => {
    const failingPool = {
      async query() {
        throw new Error('connection refused');
      },
    };
    const failingRepo = new PostgresExpenseRepository(failingPool);
    const app = createApp({ expenseRepository: failingRepo });
    const res = await request(app).get('/api/health');

    assert.equal(res.status, 503);
    assert.equal(res.body.success, false);
    assert.equal(res.body.data.storageDriver, 'postgres');
    assert.equal(res.body.data.database, 'disconnected');
  });
});

describe(
  'SpendWise PostgreSQL Integration (Supabase)',
  { skip: !env.databaseUrl },
  () => {
    let pool;
    let app;
    const testRunId = randomUUID();
    const primaryUserId = `pg-test-user-a-${testRunId}`;
    const secondaryUserId = `pg-test-user-b-${testRunId}`;

    before(async () => {
      pool = createPool(env.databaseUrl);
      await verifyDatabaseConnection(pool);
      await runMigrations(pool);
      app = createApp({ pool, storageDriver: 'postgres' });
    });

    after(async () => {
      if (pool) {
        await pool.query(
          'DELETE FROM public.expenses WHERE user_id = ANY($1)',
          [[primaryUserId, secondaryUserId]]
        );
        await pool.end();
      }
    });

    it('GET /api/health reports active postgresql storage and connected database', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.module, 'expense-management');
      assert.equal(res.body.data.storage, 'postgresql (persistent)');
      assert.equal(res.body.data.storageDriver, 'postgres');
      assert.equal(res.body.data.database, 'connected');
    });

    it('supports full CRUD lifecycle, filtering, sorting, analytics, and user isolation', async () => {
      // 1. Create
      const createRes = await request(app)
        .post('/api/expenses')
        .set('x-user-id', primaryUserId)
        .send({
          title: 'PostgreSQL Grocery Test',
          amount: 1250.5,
          category: 'Food & Dining',
          description: 'Fresh produce and pantry items',
          date: '2026-11-15',
          time: '06:30 PM',
          account: 'UPI Payment',
          status: 'Completed',
        });

      assert.equal(createRes.status, 201);
      assert.equal(createRes.body.success, true);
      assert.equal(createRes.body.data.userId, primaryUserId);
      assert.equal(createRes.body.data.amount, 1250.5);
      assert.equal(createRes.body.data.date, '2026-11-15');
      const createdId = createRes.body.data.id;

      // Second expense for filter/sort checks
      const secondRes = await request(app)
        .post('/api/expenses')
        .set('x-user-id', primaryUserId)
        .send({
          title: 'PostgreSQL Metro Pass',
          amount: 500,
          category: 'Transportation',
          description: 'Monthly commute card',
          date: '2026-11-16',
        });
      assert.equal(secondRes.status, 201);

      // 2. Read all (default sort date desc)
      const listRes = await request(app)
        .get('/api/expenses')
        .set('x-user-id', primaryUserId);
      assert.equal(listRes.status, 200);
      assert.equal(listRes.body.meta.total, 2);
      assert.equal(listRes.body.data[0].title, 'PostgreSQL Metro Pass');

      // 3. Filter & search & sort
      const searchRes = await request(app)
        .get('/api/expenses')
        .set('x-user-id', primaryUserId)
        .query({ search: 'pantry', sortBy: 'amount', sortOrder: 'asc' });
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.body.data.length, 1);
      assert.equal(searchRes.body.data[0].id, createdId);

      // 4. Read by ID
      const getRes = await request(app)
        .get(`/api/expenses/${createdId}`)
        .set('x-user-id', primaryUserId);
      assert.equal(getRes.status, 200);
      assert.equal(getRes.body.data.id, createdId);

      // 5. Invalid UUID returns 404 (not 500)
      const invalidIdRes = await request(app)
        .get('/api/expenses/non-existent-id')
        .set('x-user-id', primaryUserId);
      assert.equal(invalidIdRes.status, 404);

      // 6. User isolation
      const otherUserGet = await request(app)
        .get(`/api/expenses/${createdId}`)
        .set('x-user-id', secondaryUserId);
      assert.equal(otherUserGet.status, 404);

      // 7. Update
      const updateRes = await request(app)
        .put(`/api/expenses/${createdId}`)
        .set('x-user-id', primaryUserId)
        .send({ amount: 1400, description: 'Updated grocery total' });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.data.amount, 1400);
      assert.equal(updateRes.body.data.description, 'Updated grocery total');

      // 8. Analytics works with PostgresExpenseRepository
      const analyticsRes = await request(app)
        .get('/api/analytics/summary')
        .set('x-user-id', primaryUserId)
        .query({ referenceDate: '2026-11-20' });
      assert.equal(analyticsRes.status, 200);
      assert.equal(analyticsRes.body.data.totalSpending, 1900);

      // 9. Delete
      const delRes = await request(app)
        .delete(`/api/expenses/${createdId}`)
        .set('x-user-id', primaryUserId);
      assert.equal(delRes.status, 200);
      assert.equal(delRes.body.data.id, createdId);

      const afterDelGet = await request(app)
        .get(`/api/expenses/${createdId}`)
        .set('x-user-id', primaryUserId);
      assert.equal(afterDelGet.status, 404);
    });
  }
);
