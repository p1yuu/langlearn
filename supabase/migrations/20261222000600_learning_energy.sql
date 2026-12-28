-- Bounded, non-blocking energy mechanic for the learning dashboard.
-- Energy encourages return visits but never blocks essential learning actions.

ALTER TABLE public.learning_streaks
  ADD COLUMN IF NOT EXISTS energy_points INTEGER NOT NULL DEFAULT 5
    CHECK (energy_points BETWEEN 0 AND 5);

CREATE OR REPLACE FUNCTION public.refresh_learning_energy()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- A new study day restores the learner's focus energy.
  IF NEW.last_activity_date IS DISTINCT FROM OLD.last_activity_date THEN
    NEW.energy_points := 5;
  END IF;

  -- Completing a new lesson replenishes one point, capped at the maximum.
  IF NEW.total_lessons_completed > OLD.total_lessons_completed THEN
    NEW.energy_points := LEAST(5, GREATEST(0, COALESCE(NEW.energy_points, 5)) + 1);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_learning_energy ON public.learning_streaks;
CREATE TRIGGER trg_learning_energy
  BEFORE UPDATE ON public.learning_streaks
  FOR EACH ROW EXECUTE FUNCTION public.refresh_learning_energy();

COMMENT ON COLUMN public.learning_streaks.energy_points IS
  'Non-blocking focus energy shown in the learner dashboard; 5 is the daily maximum.';
