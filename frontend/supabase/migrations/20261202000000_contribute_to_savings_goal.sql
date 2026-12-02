CREATE OR REPLACE FUNCTION public.contribute_to_savings_goal(
  p_goal_id UUID,
  p_amount NUMERIC,
  p_date DATE,
  p_note TEXT,
  p_source_account TEXT
)
RETURNS TABLE (contribution_id UUID, goal_current_amount NUMERIC)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_current_amount NUMERIC;
  v_contribution_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Contribution amount must be greater than zero';
  END IF;

  UPDATE public.savings_goals AS goal
  SET current_amount = goal.current_amount + p_amount
  WHERE goal.id = p_goal_id
    AND goal.user_id = v_user_id
  RETURNING goal.current_amount INTO v_current_amount;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Savings goal not found';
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
    p_note,
    p_source_account
  )
  RETURNING id INTO v_contribution_id;

  RETURN QUERY SELECT v_contribution_id, v_current_amount;
END;
$$;

REVOKE ALL ON FUNCTION public.contribute_to_savings_goal(UUID, NUMERIC, DATE, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.contribute_to_savings_goal(UUID, NUMERIC, DATE, TEXT, TEXT) TO authenticated;
