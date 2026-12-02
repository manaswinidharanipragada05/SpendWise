import { randomUUID } from 'node:crypto';
import { ExpenseRepository } from './expenseRepository.js';

/**
 * TEMPORARY In-Memory Expense Repository.
 *
 * NOTE: All data is stored in process memory and resets whenever the server
 * restarts. Replace this repository with a PostgreSQL-backed implementation
 * of `ExpenseRepository` once the database connection and schema are ready.
 */
export class InMemoryExpenseRepository extends ExpenseRepository {
  constructor(initialData = []) {
    super();
    this.expenses = initialData.map((item) => ({ ...item }));
  }

  async create(userId, expenseData) {
    const now = new Date().toISOString();
    const record = {
      id: randomUUID(),
      userId,
      title: expenseData.title,
      amount: expenseData.amount,
      category: expenseData.category,
      description: expenseData.description ?? '',
      date: expenseData.date,
      time: expenseData.time ?? '',
      account: expenseData.account ?? 'General',
      status: expenseData.status ?? 'Completed',
      createdAt: now,
      updatedAt: now,
    };

    this.expenses.push(record);
    return { ...record };
  }

  async findAll(userId, filters = {}) {
    const {
      category,
      search,
      startDate,
      endDate,
      status,
      sortBy = 'date',
      sortOrder = 'desc',
    } = filters;

    let results = this.expenses.filter((item) => item.userId === userId);

    if (category) {
      const target = category.toLowerCase();
      results = results.filter((item) => item.category.toLowerCase() === target);
    }

    if (status) {
      results = results.filter((item) => item.status === status);
    }

    if (startDate) {
      results = results.filter((item) => item.date >= startDate);
    }

    if (endDate) {
      results = results.filter((item) => item.date <= endDate);
    }

    if (search) {
      const term = search.toLowerCase();
      results = results.filter(
        (item) =>
          item.title.toLowerCase().includes(term) ||
          (item.description && item.description.toLowerCase().includes(term))
      );
    }

    const direction = sortOrder === 'asc' ? 1 : -1;
    results.sort((a, b) => {
      if (sortBy === 'amount') {
        if (a.amount !== b.amount) {
          return (a.amount - b.amount) * direction;
        }
      } else {
        if (a.date !== b.date) {
          return a.date.localeCompare(b.date) * direction;
        }
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

    return {
      expenses: results.map((item) => ({ ...item })),
      total: results.length,
    };
  }

  async findById(userId, expenseId) {
    const found = this.expenses.find(
      (item) => item.id === expenseId && item.userId === userId
    );
    return found ? { ...found } : null;
  }

  async update(userId, expenseId, updateData) {
    const index = this.expenses.findIndex(
      (item) => item.id === expenseId && item.userId === userId
    );
    if (index === -1) {
      return null;
    }

    const existing = this.expenses[index];
    const updated = {
      ...existing,
      ...updateData,
      id: existing.id,
      userId: existing.userId,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    this.expenses[index] = updated;
    return { ...updated };
  }

  async delete(userId, expenseId) {
    const index = this.expenses.findIndex(
      (item) => item.id === expenseId && item.userId === userId
    );
    if (index === -1) {
      return null;
    }

    const [removed] = this.expenses.splice(index, 1);
    return { ...removed };
  }

  clear() {
    this.expenses = [];
  }
}
