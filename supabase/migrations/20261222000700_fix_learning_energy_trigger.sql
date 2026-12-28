-- Keep daily refresh and lesson replenishment deterministic when both happen in one update.
CREATE OR REPLACE FUNCTION public.refresh_learning_energy()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.last_activity_date IS DISTINCT FROM OLD.last_activity_date THEN
    NEW.energy_points := 5;
  END IF;

  IF NEW.total_lessons_completed > OLD.total_lessons_completed THEN
    NEW.energy_points := LEAST(5, GREATEST(0, COALESCE(NEW.energy_points, 5)) + 1);
  END IF;

  RETURN NEW;
END;
$$;
