-- SpendWise PostgreSQL Schema & Row Level Security (RLS) Migration
-- Run this script in your Supabase Project -> SQL Editor

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'User',
  email TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  tier TEXT NOT NULL DEFAULT 'Standard',
  currency_code TEXT NOT NULL DEFAULT 'INR' CHECK (currency_code IN ('INR', 'USD', 'EUR', 'GBP')),
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  opening_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  monthly_budget NUMERIC(14, 2) NOT NULL DEFAULT 35000.00 CHECK (monthly_budget >= 0),
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  notifications JSONB NOT NULL DEFAULT '{"driftWarnings": true, "milestoneAlerts": true, "billReminders": true}'::jsonb,
  dashboard_widgets JSONB NOT NULL DEFAULT '{"summaryCards": true, "cashFlowChart": true, "spendingBreakdown": true, "recentTransactions": true, "savingsSpotlight": true, "smartAlerts": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subtitle TEXT,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  date DATE NOT NULL,
  time TEXT,
  account TEXT NOT NULL,
  account_details TEXT,
  status TEXT NOT NULL DEFAULT 'Completed' CHECK (status IN ('Completed', 'Pending', 'Scheduled')),
  notes TEXT,
  tax_note TEXT,
  icon TEXT DEFAULT 'receipt',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.transactions (user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_category ON public.transactions (user_id, category);
CREATE INDEX IF NOT EXISTS idx_transactions_user_type ON public.transactions (user_id, type);

-- 3. SAVINGS GOALS TABLE
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subtitle TEXT,
  target_amount NUMERIC(14, 2) NOT NULL CHECK (target_amount > 0),
  current_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00 CHECK (current_amount >= 0),
  target_date DATE NOT NULL,
  category TEXT DEFAULT 'General',
  icon TEXT DEFAULT 'savings',
  image_url TEXT,
  is_priority BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_savings_goals_user ON public.savings_goals (user_id, target_date ASC);

-- 4. SAVINGS GOAL CONTRIBUTIONS TABLE
CREATE TABLE IF NOT EXISTS public.savings_goal_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  source_account TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_contributions_goal ON public.savings_goal_contributions (goal_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_goal_contributions_user ON public.savings_goal_contributions (user_id);

-- 5. RECURRING TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS public.recurring_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_due_date DATE NOT NULL,
  account TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  icon TEXT DEFAULT 'autorenew',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recurring_user_due ON public.recurring_transactions (user_id, next_due_date ASC);

-- 6. CATEGORY BUDGETS TABLE
CREATE TABLE IF NOT EXISTS public.category_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  monthly_cap NUMERIC(14, 2) NOT NULL CHECK (monthly_cap >= 0),
  color TEXT NOT NULL DEFAULT '#3525cd',
  icon TEXT NOT NULL DEFAULT 'category',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, category)
);

CREATE INDEX IF NOT EXISTS idx_category_budgets_user ON public.category_budgets (user_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goal_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_budgets ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can delete own profile" ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- Transactions Policies
CREATE POLICY "Users can view own transactions" ON public.transactions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own transactions" ON public.transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own transactions" ON public.transactions
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own transactions" ON public.transactions
  FOR DELETE USING (auth.uid() = user_id);

-- Savings Goals Policies
CREATE POLICY "Users can view own goals" ON public.savings_goals
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own goals" ON public.savings_goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own goals" ON public.savings_goals
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own goals" ON public.savings_goals
  FOR DELETE USING (auth.uid() = user_id);

-- Savings Goal Contributions Policies
CREATE POLICY "Users can view own goal contributions" ON public.savings_goal_contributions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own goal contributions" ON public.savings_goal_contributions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own goal contributions" ON public.savings_goal_contributions
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own goal contributions" ON public.savings_goal_contributions
  FOR DELETE USING (auth.uid() = user_id);

-- Recurring Transactions Policies
CREATE POLICY "Users can view own recurring rules" ON public.recurring_transactions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own recurring rules" ON public.recurring_transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own recurring rules" ON public.recurring_transactions
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own recurring rules" ON public.recurring_transactions
  FOR DELETE USING (auth.uid() = user_id);

-- Category Budgets Policies
CREATE POLICY "Users can view own category budgets" ON public.category_budgets
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own category budgets" ON public.category_budgets
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own category budgets" ON public.category_budgets
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own category budgets" ON public.category_budgets
  FOR DELETE USING (auth.uid() = user_id);

-- ==============================================================================
-- TRIGGERS & HELPER FUNCTIONS
-- ==============================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_savings_goals_updated_at BEFORE UPDATE ON public.savings_goals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_recurring_updated_at BEFORE UPDATE ON public.recurring_transactions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_category_budgets_updated_at BEFORE UPDATE ON public.category_budgets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile and default category budgets on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.category_budgets (user_id, category, monthly_cap, color, icon)
  VALUES
    (NEW.id, 'Housing', 12000, '#3525cd', 'apartment'),
    (NEW.id, 'Food & Dining', 8000, '#712ae2', 'restaurant'),
    (NEW.id, 'Shopping', 4000, '#dc4567', 'shopping_bag'),
    (NEW.id, 'Utilities & Others', 5000, '#8a4cfc', 'bolt'),
    (NEW.id, 'Transportation', 3500, '#d97706', 'commute'),
    (NEW.id, 'Entertainment', 3000, '#4f46e5', 'movie'),
    (NEW.id, 'Health & Fitness', 15000, '#16a34a', 'fitness_center')
  ON CONFLICT (user_id, category) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Secure Self-Service Account Deletion RPC
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS VOID AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Cascade deletes from auth.users remove all owned rows across tables
  DELETE FROM auth.users WHERE id = v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomic Savings Goal Contribution RPC
CREATE OR REPLACE FUNCTION public.contribute_to_savings_goal(
  p_goal_id UUID,
  p_amount NUMERIC,
  p_date DATE DEFAULT CURRENT_DATE,
  p_note TEXT DEFAULT 'Goal deposit',
  p_source_account TEXT DEFAULT 'HDFC Salary Account'
)
RETURNS TABLE (
  contribution_id UUID,
  goal_current_amount NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_new_amount NUMERIC(14, 2);
  v_contribution_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Contribution amount must be positive';
  END IF;

  UPDATE public.savings_goals
  SET current_amount = current_amount + p_amount,
      updated_at = NOW()
  WHERE id = p_goal_id
    AND user_id = v_user_id
  RETURNING current_amount INTO v_new_amount;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Savings goal not found or access denied';
  END IF;

  INSERT INTO public.savings_goal_contributions (
    goal_id,
    user_id,
    amount,
    date,
    note,
    source_account
  )
  VALUES (
    p_goal_id,
    v_user_id,
    p_amount,
    COALESCE(p_date, CURRENT_DATE),
    NULLIF(TRIM(COALESCE(p_note, '')), ''),
    COALESCE(NULLIF(TRIM(COALESCE(p_source_account, '')), ''), 'General')
  )
  RETURNING id INTO v_contribution_id;

  RETURN QUERY SELECT v_contribution_id, v_new_amount;
END;
$$;

REVOKE ALL ON FUNCTION public.contribute_to_savings_goal(UUID, NUMERIC, DATE, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.contribute_to_savings_goal(UUID, NUMERIC, DATE, TEXT, TEXT) TO authenticated;
