import { AppError } from '../utils/appError.js';
import { ExpenseRepository } from './expenseRepository.js';

const EXPENSE_COLUMNS = `
  id,
  user_id,
  title,
  amount,
  category,
  description,
  TO_CHAR(date, 'YYYY-MM-DD') AS date,
  time,
  account,
  status,
  created_at,
  updated_at
`;

const CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'ECONNRESET',
  '57P01',
  '57P02',
  '57P03',
  '08001',
  '08003',
  '08006',
]);

function mapRowToExpense(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    description: row.description ?? '',
    date: row.date,
    time: row.time ?? '',
    account: row.account ?? 'General',
    status: row.status ?? 'Completed',
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

function escapeLikePattern(term) {
  return term.replace(/[\\%_]/g, '\\$&');
}

function translateDbError(err) {
  if (err instanceof AppError) {
    return err;
  }

  if (err?.code === '23514' || err?.code === '23502') {
    return new AppError('Invalid expense data', 400);
  }

  if (CONNECTION_ERROR_CODES.has(err?.code)) {
    return new AppError('Database service unavailable', 503);
  }

  return new AppError('Database operation failed', 500);
}

/**
 * PostgreSQL-backed implementation of ExpenseRepository.
 * Uses parameterized SQL queries scoped by `user_id` on every operation.
 */
export class PostgresExpenseRepository extends ExpenseRepository {
  constructor(pool) {
    super();
    if (!pool) {
      throw new Error('PostgresExpenseRepository requires a pg Pool instance');
    }
    this.pool = pool;
  }

  async healthCheck() {
    await this.pool.query('SELECT 1');
    return true;
  }

  async create(userId, expenseData) {
    const query = `
      INSERT INTO public.expenses (
        user_id,
        title,
        amount,
        category,
        description,
        date,
        time,
        account,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9)
      RETURNING ${EXPENSE_COLUMNS}
    `;

    const values = [
      userId,
      expenseData.title,
      expenseData.amount,
      expenseData.category,
      expenseData.description ?? '',
      expenseData.date,
      expenseData.time ?? '',
      expenseData.account ?? 'General',
      expenseData.status ?? 'Completed',
    ];

    try {
      const { rows } = await this.pool.query(query, values);
      return mapRowToExpense(rows[0]);
    } catch (err) {
      throw translateDbError(err);
    }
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

    const conditions = ['user_id = $1'];
    const values = [userId];

    if (category) {
      values.push(category);
      conditions.push(`LOWER(category) = LOWER($${values.length})`);
    }

    if (status) {
      values.push(status);
      conditions.push(`status = $${values.length}`);
    }

    if (startDate) {
      values.push(startDate);
      conditions.push(`date >= $${values.length}::date`);
    }

    if (endDate) {
      values.push(endDate);
      conditions.push(`date <= $${values.length}::date`);
    }

    if (search) {
      values.push(`%${escapeLikePattern(search)}%`);
      const idx = values.length;
      conditions.push(
        `(title ILIKE $${idx} ESCAPE '\\' OR description ILIKE $${idx} ESCAPE '\\')`
      );
    }

    const orderColumn = sortBy === 'amount' ? 'amount' : 'date';
    const orderDirection = sortOrder === 'asc' ? 'ASC' : 'DESC';

    const query = `
      SELECT ${EXPENSE_COLUMNS}
      FROM public.expenses
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderColumn} ${orderDirection}, created_at DESC
    `;

    try {
      const { rows } = await this.pool.query(query, values);
      const expenses = rows.map(mapRowToExpense);
      return {
        expenses,
        total: expenses.length,
      };
    } catch (err) {
      throw translateDbError(err);
    }
  }

  async findById(userId, expenseId) {
    const query = `
      SELECT ${EXPENSE_COLUMNS}
      FROM public.expenses
      WHERE id = $1 AND user_id = $2
      LIMIT 1
    `;

    try {
      const { rows } = await this.pool.query(query, [expenseId, userId]);
      return rows[0] ? mapRowToExpense(rows[0]) : null;
    } catch (err) {
      if (err?.code === '22P02') {
        return null;
      }
      throw translateDbError(err);
    }
  }

  async update(userId, expenseId, updateData) {
    const allowedColumns = {
      title: 'title',
      amount: 'amount',
      category: 'category',
      description: 'description',
      date: 'date',
      time: 'time',
      account: 'account',
      status: 'status',
    };

    const setClauses = [];
    const values = [];

    for (const [key, column] of Object.entries(allowedColumns)) {
      if (updateData[key] !== undefined) {
        values.push(updateData[key]);
        const cast = column === 'date' ? '::date' : '';
        setClauses.push(`${column} = $${values.length}${cast}`);
      }
    }

    if (setClauses.length === 0) {
      return this.findById(userId, expenseId);
    }

    setClauses.push('updated_at = NOW()');

    values.push(expenseId, userId);
    const idParam = values.length - 1;
    const userParam = values.length;

    const query = `
      UPDATE public.expenses
      SET ${setClauses.join(', ')}
      WHERE id = $${idParam} AND user_id = $${userParam}
      RETURNING ${EXPENSE_COLUMNS}
    `;

    try {
      const { rows } = await this.pool.query(query, values);
      return rows[0] ? mapRowToExpense(rows[0]) : null;
    } catch (err) {
      if (err?.code === '22P02') {
        return null;
      }
      throw translateDbError(err);
    }
  }

  async delete(userId, expenseId) {
    const query = `
      DELETE FROM public.expenses
      WHERE id = $1 AND user_id = $2
      RETURNING ${EXPENSE_COLUMNS}
    `;

    try {
      const { rows } = await this.pool.query(query, [expenseId, userId]);
      return rows[0] ? mapRowToExpense(rows[0]) : null;
    } catch (err) {
      if (err?.code === '22P02') {
        return null;
      }
      throw translateDbError(err);
    }
  }
}
