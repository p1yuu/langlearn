-- Give field lessons clear unit context and mastery-gated roadmap progression.
UPDATE public.lessons AS l
SET title = split_part(u.title, ' · ', 2) || ' · ' || l.title
FROM public.curriculum_units AS u
WHERE l.unit_id = u.id
  AND l.learning_field_code <> 'general'
  AND l.title NOT LIKE '% · %';

DO $$
DECLARE
  v_field TEXT;
  v_unit RECORD;
  v_previous UUID;
  v_lesson RECORD;
BEGIN
  FOREACH v_field IN ARRAY ARRAY['business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality'] LOOP
    v_previous := NULL;
    FOR v_unit IN
      SELECT id FROM public.curriculum_units
      WHERE learning_field_code = v_field ORDER BY order_index
    LOOP
      FOR v_lesson IN
        SELECT id FROM public.lessons WHERE unit_id = v_unit.id ORDER BY order_index
      LOOP
        IF v_previous IS NOT NULL THEN
          INSERT INTO public.lesson_prerequisites(lesson_id, prerequisite_lesson_id)
          VALUES (v_lesson.id, v_previous)
          ON CONFLICT (lesson_id, prerequisite_lesson_id) DO NOTHING;
        END IF;
        v_previous := v_lesson.id;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;
