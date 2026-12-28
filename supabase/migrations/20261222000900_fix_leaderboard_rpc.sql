-- Avoid the PostgreSQL CURRENT_USER keyword collision in the leaderboard projection.
CREATE OR REPLACE FUNCTION public.get_learning_leaderboard(p_limit INTEGER DEFAULT 10)
RETURNS TABLE (
  rank BIGINT,
  learner_name TEXT,
  total_xp INTEGER,
  current_streak INTEGER,
  is_you BOOLEAN
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_limit INTEGER := GREATEST(1, LEAST(COALESCE(p_limit, 10), 50));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  WITH ranked AS (
    SELECT
      ROW_NUMBER() OVER (ORDER BY COALESCE(ls.total_xp, 0) DESC, COALESCE(ls.current_streak, 0) DESC, p.created_at ASC) AS row_rank,
      COALESCE(NULLIF(TRIM(p.display_name), ''), 'Learner')::TEXT AS display_name,
      COALESCE(ls.total_xp, 0)::INTEGER AS xp,
      COALESCE(ls.current_streak, 0)::INTEGER AS streak,
      (p.id = v_user_id) AS is_current_learner
    FROM public.profiles p
    JOIN public.learning_streaks ls ON ls.user_id = p.id
  )
  SELECT ranked.row_rank, ranked.display_name, ranked.xp, ranked.streak, ranked.is_current_learner
  FROM ranked
  WHERE ranked.row_rank <= v_limit
  ORDER BY ranked.row_rank;
END;
$$;
