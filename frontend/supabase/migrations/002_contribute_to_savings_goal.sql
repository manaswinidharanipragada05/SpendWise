-- Additive Migration: 002_contribute_to_savings_goal
-- Installs atomic savings goal contribution RPC for SpendWise.
-- Safe and idempotent: does not drop or modify existing tables or data.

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
