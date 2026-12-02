import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  normalizeCategory,
} from '../constants/categories.js';
import { AppError } from '../utils/appError.js';

const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_ACCOUNT_LENGTH = 80;
const MAX_TIME_LENGTH = 20;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a YYYY-MM-DD string and verifies it represents a real calendar date.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value.trim())) {
    return false;
  }
  const [year, month, day] = value.trim().split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validateCommonFields(body, { isUpdate = false } = {}) {
  const errors = [];
  const sanitized = {};

  // Title
  if (!isUpdate || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      errors.push('Title is required and must be a non-empty string');
    } else if (body.title.trim().length > MAX_TITLE_LENGTH) {
      errors.push(`Title must not exceed ${MAX_TITLE_LENGTH} characters`);
    } else {
      sanitized.title = body.title.trim();
    }
  }

  // Amount
  if (!isUpdate || body.amount !== undefined) {
    const parsedAmount =
      typeof body.amount === 'number' ? body.amount : Number(body.amount);
    if (
      body.amount === '' ||
      body.amount === null ||
      body.amount === undefined ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      errors.push('Amount must be a valid positive number');
    } else {
      sanitized.amount = Math.round(parsedAmount * 100) / 100;
    }
  }

  // Category
  if (!isUpdate || body.category !== undefined) {
    const canonicalCategory = normalizeCategory(body.category);
    if (!canonicalCategory) {
      errors.push(
        `Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}`
      );
    } else {
      sanitized.category = canonicalCategory;
    }
  }

  // Date
  if (!isUpdate || body.date !== undefined) {
    if (!isValidDateString(body.date)) {
      errors.push('Date must be a valid date in YYYY-MM-DD format');
    } else {
      sanitized.date = body.date.trim();
    }
  }

  // Description (optional)
  if (body.description !== undefined) {
    if (body.description === null) {
      sanitized.description = '';
    } else if (typeof body.description !== 'string') {
      errors.push('Description must be a string');
    } else if (body.description.trim().length > MAX_DESCRIPTION_LENGTH) {
      errors.push(
        `Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`
      );
    } else {
      sanitized.description = body.description.trim();
    }
  } else if (!isUpdate) {
    sanitized.description = '';
  }

  // Time (optional)
  if (body.time !== undefined) {
    if (body.time === null) {
      sanitized.time = '';
    } else if (
      typeof body.time !== 'string' ||
      body.time.trim().length > MAX_TIME_LENGTH
    ) {
      errors.push(`Time must be a string up to ${MAX_TIME_LENGTH} characters`);
    } else {
      sanitized.time = body.time.trim();
    }
  } else if (!isUpdate) {
    sanitized.time = '';
  }

  // Account (optional)
  if (body.account !== undefined) {
    if (body.account === null) {
      sanitized.account = '';
    } else if (
      typeof body.account !== 'string' ||
      body.account.trim().length > MAX_ACCOUNT_LENGTH
    ) {
      errors.push(
        `Account must be a string up to ${MAX_ACCOUNT_LENGTH} characters`
      );
    } else {
      sanitized.account = body.account.trim();
    }
  } else if (!isUpdate) {
    sanitized.account = 'General';
  }

  // Status (optional)
  if (body.status !== undefined) {
    if (!EXPENSE_STATUSES.includes(body.status)) {
      errors.push(`Status must be one of: ${EXPENSE_STATUSES.join(', ')}`);
    } else {
      sanitized.status = body.status;
    }
  } else if (!isUpdate) {
    sanitized.status = 'Completed';
  }

  return { errors, sanitized };
}

export function validateCreateExpense(req, _res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return next(new AppError('Invalid expense data', 400));
  }

  const { errors, sanitized } = validateCommonFields(req.body, {
    isUpdate: false,
  });

  if (errors.length > 0) {
    return next(new AppError('Invalid expense data', 400, errors));
  }

  req.validatedExpense = sanitized;
  return next();
}

export function validateUpdateExpense(req, _res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return next(new AppError('Invalid expense data', 400));
  }

  const { errors, sanitized } = validateCommonFields(req.body, {
    isUpdate: true,
  });

  if (errors.length > 0) {
    return next(new AppError('Invalid expense data', 400, errors));
  }

  if (Object.keys(sanitized).length === 0) {
    return next(
      new AppError('Invalid expense data', 400, [
        'At least one updatable expense field must be provided',
      ])
    );
  }

  req.validatedExpense = sanitized;
  return next();
}
