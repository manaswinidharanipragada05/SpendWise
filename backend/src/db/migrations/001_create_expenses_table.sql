-- Migration: 001_create_expenses_table
-- Creates the persistent expenses table and indexes for SpendWise Expense Management.
-- Safe and idempotent: never drops or modifies existing tables or data.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL CHECK (
    category IN (
      'Housing',
      'Food & Dining',
      'Shopping',
      'Utilities & Others',
      'Transportation',
      'Entertainment',
      'Health & Fitness'
    )
  ),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  date DATE NOT NULL,
  time TEXT NOT NULL DEFAULT '' CHECK (char_length(time) <= 20),
  account TEXT NOT NULL DEFAULT 'General' CHECK (char_length(account) <= 80),
  status TEXT NOT NULL DEFAULT 'Completed' CHECK (
    status IN ('Completed', 'Pending', 'Scheduled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_user_date
  ON public.expenses (user_id, date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_expenses_user_category
  ON public.expenses (user_id, category);

CREATE INDEX IF NOT EXISTS idx_expenses_user_status
  ON public.expenses (user_id, status);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_expenses_updated_at ON public.expenses;
CREATE TRIGGER update_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
