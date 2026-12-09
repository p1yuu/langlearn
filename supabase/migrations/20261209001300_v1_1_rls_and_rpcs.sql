-- Migration: 20261209001300_v1_1_rls_and_rpcs.sql
-- Purpose: RLS policies for V1.1 tables, catalog lesson visibility, answer-key hiding views, and AI cost RPC.

-- 1. Update is_lesson_owner / accessible helper for catalog templates
CREATE OR REPLACE FUNCTION public.is_lesson_accessible(p_lesson_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lessons l
    WHERE l.id = p_lesson_id
      AND (l.user_id = p_user_id OR (l.is_catalog_template = TRUE AND l.is_published = TRUE))
  );
$$;

-- Allow authenticated users to read published catalog lessons
CREATE POLICY "Users read catalog lessons" ON public.lessons
  FOR SELECT TO authenticated USING (is_catalog_template = TRUE AND is_published = TRUE);

DROP POLICY IF EXISTS "Users read own lesson content" ON public.lesson_content;
CREATE POLICY "Users read accessible lesson content" ON public.lesson_content
  FOR SELECT TO authenticated USING (public.is_lesson_accessible(lesson_id, auth.uid()));

-- Hide correct_answer, rubric_json, and is_correct from direct client reads via public views
DROP POLICY IF EXISTS "Users read own exercises" ON public.exercises;
DROP POLICY IF EXISTS "Users read own exercise options" ON public.exercise_options;

CREATE OR REPLACE VIEW public.exercises_public AS
SELECT
  e.id,
  e.lesson_id,
  e.skill_area,
  e.exercise_type,
  e.prompt,
  e.instruction,
  e.learning_objective,
  e.cefr_level,
  e.difficulty,
  e.order_index
FROM public.exercises e
WHERE public.is_lesson_accessible(e.lesson_id, auth.uid());

CREATE OR REPLACE VIEW public.exercise_options_public AS
SELECT
  o.id,
  o.exercise_id,
  o.option_text,
  o.order_index
FROM public.exercise_options o
JOIN public.exercises e ON e.id = o.exercise_id
WHERE public.is_lesson_accessible(e.lesson_id, auth.uid());

GRANT SELECT ON public.exercises_public TO authenticated;
GRANT SELECT ON public.exercise_options_public TO authenticated;

-- 2. Enable RLS on all new V1.1 tables
ALTER TABLE public.learning_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_prerequisites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_mistakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_review_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speaking_sessions ENABLE ROW LEVEL SECURITY;

-- Catalog tables (read-only for authenticated)
CREATE POLICY "Catalog objectives readable by authenticated" ON public.learning_objectives
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Catalog curriculum units readable by authenticated" ON public.curriculum_units
  FOR SELECT TO authenticated USING (is_published = TRUE);

CREATE POLICY "Lesson prerequisites readable by authenticated" ON public.lesson_prerequisites
  FOR SELECT TO authenticated USING (true);

-- User-sensitive tables (strict auth.uid() isolation)
CREATE POLICY "Users manage own skill mastery" ON public.skill_mastery
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own student mistakes" ON public.student_mistakes
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own vocab review history" ON public.vocabulary_review_history
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own recommendations" ON public.learning_recommendations
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own writing submissions" ON public.writing_submissions
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own writing evaluations" ON public.writing_evaluations
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users manage own speaking sessions" ON public.speaking_sessions
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 3. Server-only AI cost tracking RPC
CREATE OR REPLACE FUNCTION public.log_ai_cost(
  p_user_id UUID,
  p_cost_usd NUMERIC
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.usage_limits
  SET monthly_estimated_cost_usd = monthly_estimated_cost_usd + GREATEST(0, COALESCE(p_cost_usd, 0))
  WHERE user_id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.log_ai_cost(UUID, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_ai_cost(UUID, NUMERIC) TO service_role;

-- 4. Allow record_lesson_completion on both owned lessons and published catalog lessons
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.is_lesson_accessible(p_lesson_id, v_user_id) THEN
    RAISE EXCEPTION 'Forbidden: lesson is not accessible to user';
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
