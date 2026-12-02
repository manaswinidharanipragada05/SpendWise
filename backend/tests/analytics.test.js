import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import {
  calculateBudgetStatus,
  calculateCategoryBreakdown,
  calculateMonthlyComparison,
  calculateSpendingSummary,
  generateSavingSuggestions,
  generateSmartInsights,
} from '../src/analytics/index.js';
import { createApp } from '../src/app.js';
import { InMemoryExpenseRepository } from '../src/repositories/inMemoryExpenseRepository.js';

describe('Analytics & Smart Insights Unit Tests', () => {
  const sampleExpenses = [
    {
      id: '1',
      userId: 'u1',
      title: 'Coffee',
      amount: 200,
      category: 'Food & Dining',
      date: '2026-11-20',
    },
    {
      id: '2',
      userId: 'u1',
      title: 'Coffee',
      amount: 200,
      category: 'Food & Dining',
      date: '2026-11-18',
    },
    {
      id: '3',
      userId: 'u1',
      title: 'Coffee',
      amount: 200,
      category: 'Food & Dining',
      date: '2026-11-15',
    },
    {
      id: '4',
      userId: 'u1',
      title: 'Apartment Rent',
      amount: 12000,
      category: 'Housing',
      date: '2026-11-05',
    },
    {
      id: '5',
      userId: 'u1',
      title: 'Previous Month Rent',
      amount: 10000,
      category: 'Housing',
      date: '2026-10-05',
    },
  ];

  it('calculates total, daily, weekly, monthly spending and remaining budget', () => {
    const summary = calculateSpendingSummary(sampleExpenses, {
      monthlyBudget: 20000,
      referenceDate: '2026-11-20',
    });

    assert.equal(summary.totalSpending, 22600);
    assert.equal(summary.dailySpending, 200);
    assert.equal(summary.weeklySpending, 600);
    assert.equal(summary.monthlySpending, 12600);
    assert.equal(summary.remainingBudget, 7400);
    assert.equal(summary.budgetUtilizationPercentage, 63);
    assert.equal(summary.isOverBudget, false);
  });

  it('calculates category-wise breakdown, percentages, and chart datasets', () => {
    const breakdown = calculateCategoryBreakdown(sampleExpenses, {
      month: '2026-11',
    });

    assert.equal(breakdown.totalSpending, 12600);
    assert.equal(breakdown.highestSpendingCategory.category, 'Housing');
    assert.equal(breakdown.highestSpendingCategory.totalAmount, 12000);
    assert.equal(breakdown.charts.pie.length, 2);
    assert.equal(breakdown.charts.bar.length, 2);
  });

  it('calculates monthly comparison and percentage change', () => {
    const comparison = calculateMonthlyComparison(sampleExpenses, {
      referenceDate: '2026-11-20',
    });

    assert.equal(comparison.currentMonth, '2026-11');
    assert.equal(comparison.previousMonth, '2026-10');
    assert.equal(comparison.currentMonthTotal, 12600);
    assert.equal(comparison.previousMonthTotal, 10000);
    assert.equal(comparison.difference, 2600);
    assert.equal(comparison.percentageChange, 26);
    assert.equal(comparison.trend, 'increased');
  });

  it('triggers 75%, 90%, 100%, and category-exceeded budget warnings', () => {
    const status75 = calculateBudgetStatus(
      [{ amount: 750, category: 'Shopping', date: '2026-11-10' }],
      { monthlyBudget: 1000, referenceDate: '2026-11-20' }
    );
    assert.equal(status75.alertLevel, '75');
    assert.equal(status75.warnings.length, 1);

    const status90 = calculateBudgetStatus(
      [{ amount: 920, category: 'Shopping', date: '2026-11-10' }],
      { monthlyBudget: 1000, referenceDate: '2026-11-20' }
    );
    assert.equal(status90.alertLevel, '90');

    const status100 = calculateBudgetStatus(
      [{ amount: 1000, category: 'Shopping', date: '2026-11-10' }],
      { monthlyBudget: 1000, referenceDate: '2026-11-20' }
    );
    assert.equal(status100.alertLevel, '100');

    const statusExceeded = calculateBudgetStatus(
      [{ amount: 1200, category: 'Shopping', date: '2026-11-10' }],
      {
        monthlyBudget: 1000,
        categoryBudgets: [{ category: 'Shopping', monthlyCap: 500 }],
        referenceDate: '2026-11-20',
      }
    );
    assert.equal(statusExceeded.alertLevel, 'exceeded');
    assert.equal(statusExceeded.exceededCategories.length, 1);
  });

  it('generates smart insights including repeated expenses and high concentration', () => {
    const result = generateSmartInsights(sampleExpenses, {
      monthlyBudget: 15000,
      referenceDate: '2026-11-20',
    });

    assert.equal(result.hasSufficientData, true);
    assert.equal(result.repeatedExpenses.length, 1);
    assert.equal(result.repeatedExpenses[0].title, 'Coffee');
    assert.equal(result.repeatedExpenses[0].occurrences, 3);
    assert.ok(result.insights.some((i) => i.type === 'highest_category'));
    assert.ok(result.insights.some((i) => i.type === 'repeated_expense'));
    assert.ok(result.insights.some((i) => i.type === 'monthly_increase'));
  });

  it('avoids generating saving suggestions when insufficient data is available', () => {
    const result = generateSavingSuggestions(
      [{ amount: 100, category: 'Food & Dining', date: '2026-11-20' }],
      { monthlyBudget: 5000, referenceDate: '2026-11-20' }
    );

    assert.equal(result.hasSufficientData, false);
    assert.deepEqual(result.suggestions, []);
    assert.deepEqual(result.recommendedCategoryLimits, []);
  });

  it('generates personalized saving suggestions and category limits with sufficient data', () => {
    const result = generateSavingSuggestions(sampleExpenses, {
      monthlyBudget: 15000,
      referenceDate: '2026-11-20',
    });

    assert.equal(result.hasSufficientData, true);
    assert.ok(result.estimatedMonthlySavings > 0);
    assert.ok(result.recommendedCategoryLimits.length >= 2);
    assert.ok(result.suggestions.length >= 1);
  });
});

describe('Analytics & Smart Insights API Endpoints', () => {
  let repository;
  let app;

  beforeEach(async () => {
    repository = new InMemoryExpenseRepository();
    const customBudgetProvider = {
      async getBudgetForUser() {
        return {
          monthlyBudget: 10000,
          categoryBudgets: [
            { category: 'Food & Dining', monthlyCap: 2000 },
            { category: 'Shopping', monthlyCap: 3000 },
          ],
        };
      },
    };
    app = createApp({
      expenseRepository: repository,
      budgetProvider: customBudgetProvider,
    });

    await repository.create('user-1', {
      title: 'Groceries',
      amount: 2500,
      category: 'Food & Dining',
      date: '2026-11-18',
    });
    await repository.create('user-1', {
      title: 'Sneakers',
      amount: 5500,
      category: 'Shopping',
      date: '2026-11-15',
    });
    await repository.create('user-1', {
      title: 'October Shopping',
      amount: 4000,
      category: 'Shopping',
      date: '2026-10-12',
    });
    await repository.create('user-2', {
      title: 'Other User Expense',
      amount: 99999,
      category: 'Housing',
      date: '2026-11-18',
    });
  });

  it('GET /api/analytics/summary returns user-scoped spending summary', async () => {
    const res = await request(app)
      .get('/api/analytics/summary')
      .set('x-user-id', 'user-1')
      .query({ referenceDate: '2026-11-18' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.monthlySpending, 8000);
    assert.equal(res.body.data.remainingBudget, 2000);
    assert.equal(res.body.data.totalSpending, 12000);
  });

  it('GET /api/analytics/category-wise returns category breakdown for charts', async () => {
    const res = await request(app)
      .get('/api/analytics/category-wise')
      .set('x-user-id', 'user-1')
      .query({ month: '2026-11' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.highestSpendingCategory.category, 'Shopping');
    assert.equal(res.body.data.charts.pie.length, 2);
  });

  it('GET /api/analytics/monthly-comparison compares current and previous month', async () => {
    const res = await request(app)
      .get('/api/analytics/monthly-comparison')
      .set('x-user-id', 'user-1')
      .query({ referenceDate: '2026-11-18' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.currentMonthTotal, 8000);
    assert.equal(res.body.data.previousMonthTotal, 4000);
    assert.equal(res.body.data.percentageChange, 100);
    assert.equal(res.body.data.trend, 'increased');
  });

  it('GET /api/analytics/budget-status returns warnings and exceeded categories', async () => {
    const res = await request(app)
      .get('/api/analytics/budget-status')
      .set('x-user-id', 'user-1')
      .query({ referenceDate: '2026-11-18' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.alertLevel, '75');
    assert.equal(res.body.data.exceededCategories.length, 2);
  });

  it('GET /api/analytics/smart-insights returns smart spending insights', async () => {
    const res = await request(app)
      .get('/api/analytics/smart-insights')
      .set('x-user-id', 'user-1')
      .query({ referenceDate: '2026-11-18' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.hasSufficientData, true);
    assert.ok(res.body.data.insights.length >= 1);
  });

  it('GET /api/analytics/saving-suggestions returns personalized saving suggestions', async () => {
    const res = await request(app)
      .get('/api/analytics/saving-suggestions')
      .set('x-user-id', 'user-1')
      .query({ referenceDate: '2026-11-18' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.hasSufficientData, true);
    assert.ok(res.body.data.estimatedMonthlySavings > 0);
  });

  it('handles empty user dataset gracefully across analytics endpoints', async () => {
    const res = await request(app)
      .get('/api/analytics/saving-suggestions')
      .set('x-user-id', 'empty-user')
      .query({ referenceDate: '2026-11-18' });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.hasSufficientData, false);
  });

  it('returns 400 for invalid referenceDate or month query parameters', async () => {
    const badDate = await request(app)
      .get('/api/analytics/summary')
      .query({ referenceDate: '2026-02-30' });
    assert.equal(badDate.status, 400);
    assert.equal(badDate.body.success, false);

    const badMonth = await request(app)
      .get('/api/analytics/category-wise')
      .query({ month: 'invalid-month' });
    assert.equal(badMonth.status, 400);
    assert.equal(badMonth.body.success, false);
  });
});
