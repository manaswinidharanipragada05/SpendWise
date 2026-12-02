import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { EXPENSE_CATEGORIES } from '../src/constants/categories.js';
import { InMemoryExpenseRepository } from '../src/repositories/inMemoryExpenseRepository.js';

describe('SpendWise Expense Management API', () => {
  let repository;
  let app;

  beforeEach(() => {
    repository = new InMemoryExpenseRepository();
    app = createApp({ expenseRepository: repository });
  });

  const sampleExpense = {
    title: 'Grocery Shopping',
    amount: 1250.5,
    category: 'Food & Dining',
    description: 'Weekly fruits and vegetables',
    date: '2026-11-15',
    time: '06:30 PM',
    account: 'UPI Payment',
    status: 'Completed',
  };

  describe('Health & Categories', () => {
    it('GET /api/health returns service status', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.module, 'expense-management');
    });

    it('GET /api/expenses/categories returns approved categories', async () => {
      const res = await request(app).get('/api/expenses/categories');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.deepEqual(res.body.data, EXPENSE_CATEGORIES);
    });
  });

  describe('CRUD Operations', () => {
    it('POST /api/expenses adds a new expense and ignores spoofed userId', async () => {
      const res = await request(app)
        .post('/api/expenses')
        .set('x-user-id', 'user-123')
        .send({
          ...sampleExpense,
          userId: 'attacker-999',
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.message, 'Expense added successfully');
      assert.ok(res.body.data.id);
      assert.equal(res.body.data.userId, 'user-123');
      assert.equal(res.body.data.title, sampleExpense.title);
      assert.equal(res.body.data.amount, 1250.5);
      assert.equal(res.body.data.category, 'Food & Dining');
      assert.ok(res.body.data.createdAt);
      assert.ok(res.body.data.updatedAt);
    });

    it('GET /api/expenses retrieves all expenses for the user', async () => {
      await request(app).post('/api/expenses').send(sampleExpense);
      await request(app)
        .post('/api/expenses')
        .send({
          title: 'Metro Pass',
          amount: 500,
          category: 'Transportation',
          date: '2026-11-16',
        });

      const res = await request(app).get('/api/expenses');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 2);
      assert.equal(res.body.meta.total, 2);
      // Default sort: date desc
      assert.equal(res.body.data[0].title, 'Metro Pass');
    });

    it('GET /api/expenses/:id retrieves a single expense', async () => {
      const created = await request(app)
        .post('/api/expenses')
        .send(sampleExpense);
      const id = created.body.data.id;

      const res = await request(app).get(`/api/expenses/${id}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.id, id);
      assert.equal(res.body.data.title, sampleExpense.title);
    });

    it('PUT /api/expenses/:id updates an existing expense', async () => {
      const created = await request(app)
        .post('/api/expenses')
        .send(sampleExpense);
      const id = created.body.data.id;

      const res = await request(app)
        .put(`/api/expenses/${id}`)
        .send({
          amount: 1400,
          description: 'Updated weekly groceries',
        });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.message, 'Expense updated successfully');
      assert.equal(res.body.data.amount, 1400);
      assert.equal(res.body.data.description, 'Updated weekly groceries');
      assert.equal(res.body.data.title, sampleExpense.title);
    });

    it('DELETE /api/expenses/:id deletes an existing expense', async () => {
      const created = await request(app)
        .post('/api/expenses')
        .send(sampleExpense);
      const id = created.body.data.id;

      const delRes = await request(app).delete(`/api/expenses/${id}`);
      assert.equal(delRes.status, 200);
      assert.equal(delRes.body.success, true);
      assert.equal(delRes.body.message, 'Expense deleted successfully');

      const getRes = await request(app).get(`/api/expenses/${id}`);
      assert.equal(getRes.status, 404);
      assert.equal(getRes.body.success, false);
    });
  });

  describe('Filtering, Search, and Sorting', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/expenses')
        .send({
          title: 'Monthly Rent',
          amount: 12000,
          category: 'Housing',
          description: 'Apartment rent for November',
          date: '2026-11-01',
        });
      await request(app)
        .post('/api/expenses')
        .send({
          title: 'Dinner Out',
          amount: 850,
          category: 'Food & Dining',
          description: 'Biryani with friends',
          date: '2026-11-10',
        });
      await request(app)
        .post('/api/expenses')
        .send({
          title: 'Gym Membership',
          amount: 1500,
          category: 'Health & Fitness',
          description: 'Monthly fitness renewal',
          date: '2026-11-20',
        });
    });

    it('GET /api/expenses/category/:category filters by category', async () => {
      const res = await request(app).get(
        `/api/expenses/category/${encodeURIComponent('Food & Dining')}`
      );
      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].title, 'Dinner Out');
    });

    it('GET /api/expenses?category=... filters by category query param', async () => {
      const res = await request(app)
        .get('/api/expenses')
        .query({ category: 'Housing' });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].title, 'Monthly Rent');
    });

    it('GET /api/expenses?search=... searches title and description', async () => {
      const resByTitle = await request(app)
        .get('/api/expenses')
        .query({ search: 'gym' });
      assert.equal(resByTitle.status, 200);
      assert.equal(resByTitle.body.data.length, 1);
      assert.equal(resByTitle.body.data[0].title, 'Gym Membership');

      const resByDesc = await request(app)
        .get('/api/expenses')
        .query({ search: 'biryani' });
      assert.equal(resByDesc.status, 200);
      assert.equal(resByDesc.body.data.length, 1);
      assert.equal(resByDesc.body.data[0].title, 'Dinner Out');
    });

    it('GET /api/expenses?startDate=...&endDate=... filters by date range', async () => {
      const res = await request(app)
        .get('/api/expenses')
        .query({ startDate: '2026-11-05', endDate: '2026-11-15' });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].title, 'Dinner Out');
    });

    it('GET /api/expenses?sortBy=amount&sortOrder=asc sorts by amount ascending', async () => {
      const res = await request(app)
        .get('/api/expenses')
        .query({ sortBy: 'amount', sortOrder: 'asc' });
      assert.equal(res.status, 200);
      assert.deepEqual(
        res.body.data.map((e) => e.amount),
        [850, 1500, 12000]
      );
    });
  });

  describe('User Isolation', () => {
    it('prevents a user from viewing, updating, or deleting another user’s expense', async () => {
      const created = await request(app)
        .post('/api/expenses')
        .set('x-user-id', 'user-a')
        .send(sampleExpense);
      const id = created.body.data.id;

      const listB = await request(app)
        .get('/api/expenses')
        .set('x-user-id', 'user-b');
      assert.equal(listB.status, 200);
      assert.equal(listB.body.data.length, 0);

      const getB = await request(app)
        .get(`/api/expenses/${id}`)
        .set('x-user-id', 'user-b');
      assert.equal(getB.status, 404);

      const putB = await request(app)
        .put(`/api/expenses/${id}`)
        .set('x-user-id', 'user-b')
        .send({ amount: 999 });
      assert.equal(putB.status, 404);

      const delB = await request(app)
        .delete(`/api/expenses/${id}`)
        .set('x-user-id', 'user-b');
      assert.equal(delB.status, 404);
    });
  });

  describe('Validation & Error Handling', () => {
    it('rejects negative or zero amount', async () => {
      const res = await request(app)
        .post('/api/expenses')
        .send({ ...sampleExpense, amount: -50 });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('rejects missing title', async () => {
      const { title: _omitted, ...withoutTitle } = sampleExpense;
      const res = await request(app)
        .post('/api/expenses')
        .send(withoutTitle);
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('rejects unapproved category', async () => {
      const res = await request(app)
        .post('/api/expenses')
        .send({ ...sampleExpense, category: 'Gambling' });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('rejects invalid calendar date', async () => {
      const res = await request(app)
        .post('/api/expenses')
        .send({ ...sampleExpense, date: '2026-02-30' });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('rejects overlong description', async () => {
      const res = await request(app)
        .post('/api/expenses')
        .send({ ...sampleExpense, description: 'a'.repeat(501) });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('rejects empty PUT update body', async () => {
      const created = await request(app)
        .post('/api/expenses')
        .send(sampleExpense);
      const res = await request(app)
        .put(`/api/expenses/${created.body.data.id}`)
        .send({});
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('returns 400 when startDate is after endDate', async () => {
      const res = await request(app)
        .get('/api/expenses')
        .query({ startDate: '2026-12-10', endDate: '2026-12-01' });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it('returns 404 for non-existent expense ID', async () => {
      const res = await request(app).get('/api/expenses/non-existent-id');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
    });

    it('returns 404 for unknown API route', async () => {
      const res = await request(app).get('/api/unknown-route');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
    });
  });
});
