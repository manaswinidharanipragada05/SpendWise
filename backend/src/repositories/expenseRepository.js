/**
 * ExpenseRepository defines the data-access contract for Expense Management.
 *
 * Any storage implementation (temporary in-memory or future PostgreSQL)
 * must implement all methods below and enforce `userId` scoping on every
 * query so users can never read or modify another user's expenses.
 */
export class ExpenseRepository {
  async create(_userId, _expenseData) {
    throw new Error('ExpenseRepository.create() must be implemented');
  }

  async findAll(_userId, _filters = {}) {
    throw new Error('ExpenseRepository.findAll() must be implemented');
  }

  async findById(_userId, _expenseId) {
    throw new Error('ExpenseRepository.findById() must be implemented');
  }

  async update(_userId, _expenseId, _updateData) {
    throw new Error('ExpenseRepository.update() must be implemented');
  }

  async delete(_userId, _expenseId) {
    throw new Error('ExpenseRepository.delete() must be implemented');
  }
}
