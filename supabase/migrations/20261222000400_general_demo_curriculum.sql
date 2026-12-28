-- General English investor pathway: three structured units with five lessons each.
DO $$
DECLARE
  v_lang UUID;
  v_unit_id UUID;
  v_lesson_id UUID;
  v_ex_id UUID;
  v_unit_idx INTEGER;
  v_lesson_idx INTEGER;
  v_ex_idx INTEGER;
  v_unit_title TEXT;
  v_lesson_title TEXT;
  v_term TEXT;
  v_terms TEXT[] := ARRAY['introduce','schedule','direction','reservation','opinion'];
  v_units TEXT[] := ARRAY['Everyday Conversations','Practical Reading & Listening','Confident Communication'];
  v_lessons TEXT[][] := ARRAY[
    ARRAY['Introductions & greetings','Daily routines','Finding places','Ordering food','Weekend plans'],
    ARRAY['Reading signs','Travel announcements','Hotel check-in','Healthy habits','Neighborhood stories'],
    ARRAY['Past experiences','Future plans','Sharing opinions','Everyday review','General English checkpoint']
  ];
BEGIN
  SELECT id INTO v_lang FROM public.languages WHERE code = 'en';
  FOR v_unit_idx IN 1..3 LOOP
    v_unit_title := 'General English · ' || v_units[v_unit_idx];
    SELECT id INTO v_unit_id FROM public.curriculum_units WHERE language_id = v_lang AND learning_field_code = 'general' AND title = v_unit_title LIMIT 1;
    IF v_unit_id IS NULL THEN
      INSERT INTO public.curriculum_units(language_id, level_code, domain, title, description, order_index, is_published, learning_field_code, scenario_tag, teaching_explanation, assessment_criteria)
      VALUES (v_lang, 'A1', 'functional_communication', v_unit_title, 'Build clear English for everyday conversations, practical reading, and confident communication.', 700 + v_unit_idx, TRUE, 'general', 'general_everyday_context', 'Use short, accurate English sentences in a familiar situation.', 'Communicate the target task with at least 70% accuracy.')
      RETURNING id INTO v_unit_id;
    END IF;
    FOR v_lesson_idx IN 1..5 LOOP
      v_lesson_title := v_units[v_unit_idx] || ' · ' || v_lessons[v_unit_idx][v_lesson_idx];
      SELECT id INTO v_lesson_id FROM public.lessons WHERE unit_id = v_unit_id AND title = v_lesson_title LIMIT 1;
      IF v_lesson_id IS NULL THEN
        INSERT INTO public.lessons(language_id, unit_id, level_code, domain, lesson_type, title, objective, estimated_minutes, order_index, is_ai_generated, is_catalog_template, is_published, learning_field_code, scenario_tag, min_pass_score)
        VALUES (v_lang, v_unit_id, 'A1', 'functional_communication', CASE WHEN v_unit_idx = 2 THEN 'reading' ELSE 'mixed' END, v_lesson_title, 'Use English naturally in ' || lower(v_lessons[v_unit_idx][v_lesson_idx]) || '.', 8, v_lesson_idx, FALSE, TRUE, TRUE, 'general', 'general_scenario', 70)
        RETURNING id INTO v_lesson_id;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM public.lesson_content WHERE lesson_id = v_lesson_id) THEN
        INSERT INTO public.lesson_content(lesson_id, content_type, title, body, order_index)
        VALUES (v_lesson_id, 'dialogue', 'Everyday English scenario', 'A: Can you help me with this situation? B: Of course. Let us use clear English and check the key detail together.', 1);
      END IF;
      FOR v_ex_idx IN 1..3 LOOP
        v_term := v_terms[((v_lesson_idx + v_ex_idx - 2) % array_length(v_terms, 1)) + 1];
        IF NOT EXISTS (SELECT 1 FROM public.exercises WHERE lesson_id = v_lesson_id AND order_index = v_ex_idx) THEN
          INSERT INTO public.exercises(lesson_id, skill_area, exercise_type, prompt, instruction, learning_objective, correct_answer, explanation, cefr_level, difficulty, order_index)
          VALUES (v_lesson_id, CASE v_ex_idx WHEN 1 THEN 'vocabulary' WHEN 2 THEN 'reading' ELSE 'speaking' END, CASE v_ex_idx WHEN 1 THEN 'multiple_choice' WHEN 2 THEN 'fill_blank' ELSE 'speaking_prompt' END,
            CASE v_ex_idx WHEN 1 THEN 'Which word helps with this everyday task: ' || v_term || '?'
              WHEN 2 THEN 'Complete the sentence: I can clearly explain my ____.'
              ELSE 'Write one short sentence about ' || lower(v_lessons[v_unit_idx][v_lesson_idx]) || '.' END,
            CASE v_ex_idx WHEN 1 THEN 'Choose the useful everyday word.' WHEN 2 THEN 'Type the missing word.' ELSE 'Write one clear sentence.' END,
            'Use everyday English in context.', v_term, 'Use the word in a complete, clear sentence.', 'A1', 1, v_ex_idx)
          RETURNING id INTO v_ex_id;
        END IF;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;

-- Add deterministic options to the General English multiple-choice exercises.
INSERT INTO public.exercise_options(exercise_id, option_text, is_correct, order_index)
SELECT e.id, e.correct_answer, TRUE, 1 FROM public.exercises e
JOIN public.lessons l ON l.id = e.lesson_id
JOIN public.curriculum_units u ON u.id = l.unit_id
WHERE l.learning_field_code = 'general' AND u.title LIKE 'General English · %' AND l.title LIKE ANY (ARRAY['%Introductions & greetings','%Daily routines','%Finding places','%Ordering food','%Weekend plans','%Reading signs','%Travel announcements','%Hotel check-in','%Healthy habits','%Neighborhood stories','%Past experiences','%Future plans','%Sharing opinions','%Everyday review','%General English checkpoint'])
  AND e.exercise_type = 'multiple_choice'
  AND NOT EXISTS (SELECT 1 FROM public.exercise_options o WHERE o.exercise_id = e.id);
