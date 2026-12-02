import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  normalizeCategory,
} from '../constants/categories.js';
import { isValidDateString } from '../middleware/validateExpense.js';
import { AppError } from '../utils/appError.js';

const ALLOWED_SORT_FIELDS = ['date', 'amount'];
const ALLOWED_SORT_ORDERS = ['asc', 'desc'];

export class ExpenseService {
  constructor(expenseRepository) {
    if (!expenseRepository) {
      throw new Error('ExpenseService requires an expenseRepository instance');
    }
    this.expenseRepository = expenseRepository;
  }

  getCategories() {
    return [...EXPENSE_CATEGORIES];
  }

  async createExpense(userId, expenseData) {
    return this.expenseRepository.create(userId, expenseData);
  }

  async getExpenses(userId, query = {}) {
    const filters = this.#parseFilters(query);
    return this.expenseRepository.findAll(userId, filters);
  }

  async getExpensesByCategory(userId, categoryParam, query = {}) {
    const canonicalCategory = normalizeCategory(categoryParam);
    if (!canonicalCategory) {
      throw new AppError(
        `Invalid category. Allowed categories: ${EXPENSE_CATEGORIES.join(', ')}`,
        400
      );
    }

    const filters = this.#parseFilters({
      ...query,
      category: canonicalCategory,
    });
    return this.expenseRepository.findAll(userId, filters);
  }

  async getExpenseById(userId, expenseId) {
    const expense = await this.expenseRepository.findById(userId, expenseId);
    if (!expense) {
      throw new AppError('Expense not found', 404);
    }
    return expense;
  }

  async updateExpense(userId, expenseId, updateData) {
    const updated = await this.expenseRepository.update(
      userId,
      expenseId,
      updateData
    );
    if (!updated) {
      throw new AppError('Expense not found', 404);
    }
    return updated;
  }

  async deleteExpense(userId, expenseId) {
    const deleted = await this.expenseRepository.delete(userId, expenseId);
    if (!deleted) {
      throw new AppError('Expense not found', 404);
    }
    return deleted;
  }

  #parseFilters(query) {
    const filters = {};

    if (query.category !== undefined && query.category !== '') {
      const canonical = normalizeCategory(query.category);
      if (!canonical) {
        throw new AppError(
          `Invalid category filter. Allowed categories: ${EXPENSE_CATEGORIES.join(', ')}`,
          400
        );
      }
      filters.category = canonical;
    }

    if (query.status !== undefined && query.status !== '') {
      if (!EXPENSE_STATUSES.includes(query.status)) {
        throw new AppError(
          `Invalid status filter. Allowed statuses: ${EXPENSE_STATUSES.join(', ')}`,
          400
        );
      }
      filters.status = query.status;
    }

    if (query.startDate !== undefined && query.startDate !== '') {
      if (!isValidDateString(query.startDate)) {
        throw new AppError(
          'Invalid startDate. Expected YYYY-MM-DD format',
          400
        );
      }
      filters.startDate = query.startDate.trim();
    }

    if (query.endDate !== undefined && query.endDate !== '') {
      if (!isValidDateString(query.endDate)) {
        throw new AppError('Invalid endDate. Expected YYYY-MM-DD format', 400);
      }
      filters.endDate = query.endDate.trim();
    }

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      throw new AppError('startDate cannot be after endDate', 400);
    }

    if (typeof query.search === 'string' && query.search.trim().length > 0) {
      filters.search = query.search.trim();
    }

    if (query.sortBy !== undefined && query.sortBy !== '') {
      if (!ALLOWED_SORT_FIELDS.includes(query.sortBy)) {
        throw new AppError(
          `Invalid sortBy. Allowed values: ${ALLOWED_SORT_FIELDS.join(', ')}`,
          400
        );
      }
      filters.sortBy = query.sortBy;
    }

    if (query.sortOrder !== undefined && query.sortOrder !== '') {
      const normalizedOrder = String(query.sortOrder).toLowerCase();
      if (!ALLOWED_SORT_ORDERS.includes(normalizedOrder)) {
        throw new AppError(
          `Invalid sortOrder. Allowed values: ${ALLOWED_SORT_ORDERS.join(', ')}`,
          400
        );
      }
      filters.sortOrder = normalizedOrder;
    }

    return filters;
  }
}
