DO $$
DECLARE
  v_unit RECORD;
  v_lesson RECORD;
  v_previous UUID;
BEGIN
  v_previous := NULL;
  FOR v_unit IN SELECT id FROM public.curriculum_units WHERE learning_field_code = 'general' AND title LIKE 'General English · %' ORDER BY order_index LOOP
    FOR v_lesson IN SELECT id FROM public.lessons WHERE unit_id = v_unit.id ORDER BY order_index LOOP
      IF v_previous IS NOT NULL THEN
        INSERT INTO public.lesson_prerequisites(lesson_id, prerequisite_lesson_id)
        VALUES (v_lesson.id, v_previous)
        ON CONFLICT (lesson_id, prerequisite_lesson_id) DO NOTHING;
      END IF;
      v_previous := v_lesson.id;
    END LOOP;
  END LOOP;
END $$;
