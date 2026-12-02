export const EXPENSE_CATEGORIES = Object.freeze([
  'Housing',
  'Food & Dining',
  'Shopping',
  'Utilities & Others',
  'Transportation',
  'Entertainment',
  'Health & Fitness',
]);

export const EXPENSE_STATUSES = Object.freeze([
  'Completed',
  'Pending',
  'Scheduled',
]);

/**
 * Matches a category string against the approved list (case-insensitive)
 * and returns the canonical category name, or null if invalid.
 */
export function normalizeCategory(category) {
  if (typeof category !== 'string') return null;
  const trimmed = category.trim().toLowerCase();
  return (
    EXPENSE_CATEGORIES.find((item) => item.toLowerCase() === trimmed) ?? null
  );
}
