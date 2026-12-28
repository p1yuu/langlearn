-- Enforce roadmap prerequisites in the authoritative completion RPC.
-- Client-side lock states remain a UX affordance; this check protects the learning contract.

CREATE OR REPLACE FUNCTION public.record_lesson_completion(
  p_lesson_id UUID,
  p_score NUMERIC,
  p_xp_earned INTEGER,
  p_minutes_practiced INTEGER DEFAULT 5
)
RETURNS TABLE (
  new_streak INTEGER,
  total_xp INTEGER,
  total_lessons_completed INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_today DATE := CURRENT_DATE;
  v_last_date DATE;
  v_current_streak INTEGER;
  v_longest_streak INTEGER;
  v_total_xp INTEGER;
  v_total_lessons INTEGER;
  v_already_completed BOOLEAN;
  v_missing_prerequisite TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.is_lesson_accessible(p_lesson_id, v_user_id) THEN
    RAISE EXCEPTION 'Forbidden: lesson is not accessible to user';
  END IF;

  SELECT prereq.title
  INTO v_missing_prerequisite
  FROM public.lesson_prerequisites lp
  JOIN public.lessons prereq ON prereq.id = lp.prerequisite_lesson_id
  LEFT JOIN public.user_lesson_progress progress
    ON progress.user_id = v_user_id
   AND progress.lesson_id = prereq.id
  WHERE lp.lesson_id = p_lesson_id
    AND (
      progress.lesson_id IS NULL
      OR progress.status <> 'completed'
      OR COALESCE(progress.score, 0) < COALESCE(prereq.min_pass_score, 70)
    )
  LIMIT 1;

  IF v_missing_prerequisite IS NOT NULL THEN
    RAISE EXCEPTION 'PREREQUISITE_NOT_MET: Complete "%" with the required score first.', v_missing_prerequisite;
  END IF;

  SELECT (status = 'completed') INTO v_already_completed
  FROM public.user_lesson_progress
  WHERE user_id = v_user_id AND lesson_id = p_lesson_id;

  INSERT INTO public.user_lesson_progress (
    user_id, lesson_id, status, score, xp_earned, attempts_count, completed_at
  )
  VALUES (
    v_user_id, p_lesson_id, 'completed', p_score, GREATEST(0, p_xp_earned), 1, NOW()
  )
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET
    status = 'completed',
    score = GREATEST(COALESCE(public.user_lesson_progress.score, 0), EXCLUDED.score),
    xp_earned = public.user_lesson_progress.xp_earned + EXCLUDED.xp_earned,
    attempts_count = public.user_lesson_progress.attempts_count + 1,
    completed_at = COALESCE(public.user_lesson_progress.completed_at, NOW());

  SELECT last_activity_date, current_streak, longest_streak, ls.total_xp, ls.total_lessons_completed
  INTO v_last_date, v_current_streak, v_longest_streak, v_total_xp, v_total_lessons
  FROM public.learning_streaks ls
  WHERE ls.user_id = v_user_id
  FOR UPDATE;

  IF v_last_date IS NULL THEN
    v_current_streak := 1;
  ELSIF v_last_date = v_today THEN
    v_current_streak := GREATEST(v_current_streak, 1);
  ELSIF v_last_date = v_today - INTERVAL '1 day' THEN
    v_current_streak := v_current_streak + 1;
  ELSE
    v_current_streak := 1;
  END IF;

  v_longest_streak := GREATEST(COALESCE(v_longest_streak, 0), v_current_streak);
  v_total_xp := COALESCE(v_total_xp, 0) + GREATEST(0, p_xp_earned);
  v_total_lessons := COALESCE(v_total_lessons, 0) + CASE WHEN COALESCE(v_already_completed, FALSE) THEN 0 ELSE 1 END;

  UPDATE public.learning_streaks
  SET
    current_streak = v_current_streak,
    longest_streak = v_longest_streak,
    last_activity_date = v_today,
    total_xp = v_total_xp,
    total_lessons_completed = v_total_lessons,
    total_minutes_practiced = total_minutes_practiced + GREATEST(1, p_minutes_practiced)
  WHERE user_id = v_user_id;

  INSERT INTO public.user_achievements (user_id, achievement_id)
  SELECT v_user_id, a.id
  FROM public.achievements a
  WHERE (a.category = 'lessons' AND v_total_lessons >= a.threshold)
     OR (a.category = 'streak' AND v_current_streak >= a.threshold)
  ON CONFLICT (user_id, achievement_id) DO NOTHING;

  RETURN QUERY SELECT v_current_streak, v_total_xp, v_total_lessons;
END;
$$;

