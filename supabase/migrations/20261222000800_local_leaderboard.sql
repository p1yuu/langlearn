-- Privacy-conscious leaderboard for the authenticated local/demo cohort.
-- Only display name, XP, streak, and rank are exposed; email and identifiers stay private.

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
      (p.id = v_user_id) AS current_user
    FROM public.profiles p
    JOIN public.learning_streaks ls ON ls.user_id = p.id
  )
  SELECT row_rank, display_name, xp, streak, current_user
  FROM ranked
  WHERE row_rank <= v_limit
  ORDER BY row_rank;
END;
$$;

REVOKE ALL ON FUNCTION public.get_learning_leaderboard(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_learning_leaderboard(INTEGER) TO authenticated;
