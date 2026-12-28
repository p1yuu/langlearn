-- Field curriculum catalog: separate professional roadmaps from General English.
ALTER TABLE public.curriculum_units ADD COLUMN IF NOT EXISTS learning_field_code VARCHAR(32) NOT NULL DEFAULT 'general';
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS learning_field_code VARCHAR(32) NOT NULL DEFAULT 'general';

ALTER TABLE public.curriculum_units DROP CONSTRAINT IF EXISTS curriculum_units_learning_field_code_check;
ALTER TABLE public.curriculum_units ADD CONSTRAINT curriculum_units_learning_field_code_check CHECK (learning_field_code IN ('general','business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality'));
ALTER TABLE public.lessons DROP CONSTRAINT IF EXISTS lessons_learning_field_code_check;
ALTER TABLE public.lessons ADD CONSTRAINT lessons_learning_field_code_check CHECK (learning_field_code IN ('general','business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality'));

DO $$
DECLARE
  v_lang UUID;
  v_fields TEXT[] := ARRAY['business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality'];
  v_labels TEXT[] := ARRAY['Business English','Medical English','Software & IT English','Cybersecurity English','Legal English','Finance & Banking English','Travel & Tourism English','Aviation English','Engineering English','Academic English','Hospitality English'];
  v_domains TEXT[] := ARRAY['business_english','functional_communication','functional_communication','functional_communication','academic_english','business_english','functional_communication','functional_communication','functional_communication','academic_english','functional_communication'];
  v_terms TEXT[];
  v_unit_titles TEXT[] := ARRAY['Core Vocabulary & Context','Professional Scenarios','Clear Communication & Review'];
  v_unit_id UUID;
  v_lesson_id UUID;
  v_field TEXT;
  v_label TEXT;
  v_domain TEXT;
  v_term TEXT;
  v_unit_title TEXT;
  v_lesson_title TEXT;
  v_scenario TEXT;
  v_unit_idx INTEGER;
  v_lesson_idx INTEGER;
  v_ex_idx INTEGER;
  v_ex_id UUID;
BEGIN
  SELECT id INTO v_lang FROM public.languages WHERE code = 'en';
  IF v_lang IS NULL THEN RAISE EXCEPTION 'English language seed is missing'; END IF;

  FOR v_unit_idx IN 1..array_length(v_fields, 1) LOOP
    v_field := v_fields[v_unit_idx];
    v_label := v_labels[v_unit_idx];
    v_domain := v_domains[v_unit_idx];
    v_terms := CASE v_field
      WHEN 'business' THEN ARRAY['agenda','stakeholder','negotiate']
      WHEN 'medical' THEN ARRAY['symptom','dosage','triage']
      WHEN 'software' THEN ARRAY['repository','deployment','backlog']
      WHEN 'cybersecurity' THEN ARRAY['vulnerability','breach','mitigation']
      WHEN 'legal' THEN ARRAY['clause','liability','jurisdiction']
      WHEN 'finance' THEN ARRAY['portfolio','liquidity','forecast']
      WHEN 'tourism' THEN ARRAY['itinerary','reservation','departure']
      WHEN 'aviation' THEN ARRAY['runway','clearance','turbulence']
      WHEN 'engineering' THEN ARRAY['tolerance','prototype','specification']
      WHEN 'academic' THEN ARRAY['hypothesis','evidence','methodology']
      ELSE ARRAY['concierge','amenity','checkout']
    END;

    FOR v_lesson_idx IN 1..3 LOOP
      v_unit_title := v_label || ' · ' || v_unit_titles[v_lesson_idx];
      SELECT id INTO v_unit_id FROM public.curriculum_units
        WHERE language_id = v_lang AND learning_field_code = v_field AND title = v_unit_title LIMIT 1;
      IF v_unit_id IS NULL THEN
        INSERT INTO public.curriculum_units(language_id, level_code, domain, title, description, order_index, is_published, learning_field_code, scenario_tag, teaching_explanation, assessment_criteria)
        VALUES (v_lang, 'A1', v_domain, v_unit_title,
          'Build practical ' || lower(v_label) || ' vocabulary through guided scenarios and clear English foundations.',
          500 + (v_unit_idx * 10) + v_lesson_idx, TRUE, v_field, v_field || '_professional_context',
          'Use the target term in a short, accurate sentence before moving to the next scenario.',
          'Identify the key term and communicate the scenario clearly with at least 70% accuracy.')
        RETURNING id INTO v_unit_id;
      END IF;

      FOR v_ex_idx IN 1..5 LOOP
        v_lesson_title := CASE v_field
          WHEN 'business' THEN (ARRAY['Meeting agendas','Stakeholder updates','Polite requests','Negotiation signals','Client follow-ups'])[v_ex_idx]
          WHEN 'medical' THEN (ARRAY['Welcoming a patient','Describing symptoms','Explaining dosage','Clinical handovers','Discharge conversations'])[v_ex_idx]
          WHEN 'software' THEN (ARRAY['Repository language','Sprint updates','Bug reports','Deployment notes','Technical interviews'])[v_ex_idx]
          WHEN 'cybersecurity' THEN (ARRAY['Security terminology','Incident timelines','Risk communication','Mitigation plans','Executive briefings'])[v_ex_idx]
          WHEN 'legal' THEN (ARRAY['Contract clauses','Client intake','Liability language','Court procedure','Plain-language summaries'])[v_ex_idx]
          WHEN 'finance' THEN (ARRAY['Banking basics','Portfolio reviews','Market forecasts','Risk disclosures','Client recommendations'])[v_ex_idx]
          WHEN 'tourism' THEN (ARRAY['Planning an itinerary','Handling reservations','Giving directions','Managing delays','Guest recommendations'])[v_ex_idx]
          WHEN 'aviation' THEN (ARRAY['Airport vocabulary','Gate announcements','Flight clearance','Weather briefings','Crew coordination'])[v_ex_idx]
          WHEN 'engineering' THEN (ARRAY['Project specifications','Design reviews','Testing tolerances','Safety briefings','Prototype presentations'])[v_ex_idx]
          WHEN 'academic' THEN (ARRAY['Research questions','Evaluating evidence','Methods sections','Seminar discussion','Presenting findings'])[v_ex_idx]
          ELSE (ARRAY['Welcoming a guest','Hotel amenities','Concierge requests','Resolving complaints','Smooth checkout'])[v_ex_idx]
        END;
        v_scenario := CASE v_unit_idx
          WHEN 1 THEN 'Learn the core ' || lower(v_label) || ' term in a realistic workplace context.'
          WHEN 2 THEN 'Practice a field-specific conversation with a colleague, client, or customer.'
          ELSE 'Review the field language and give a clear professional response.'
        END;
        SELECT id INTO v_lesson_id FROM public.lessons WHERE unit_id = v_unit_id AND title = v_lesson_title LIMIT 1;
        IF v_lesson_id IS NULL THEN
          INSERT INTO public.lessons(language_id, unit_id, level_code, domain, lesson_type, title, objective, estimated_minutes, order_index, is_ai_generated, is_catalog_template, is_published, learning_field_code, scenario_tag, min_pass_score)
          VALUES (v_lang, v_unit_id, 'A1', v_domain, CASE WHEN v_lesson_idx IN (1,2) THEN 'vocabulary' ELSE 'mixed' END,
            v_lesson_title, v_scenario, 8, v_lesson_idx, FALSE, TRUE, TRUE, v_field, v_field || '_scenario', 70)
          RETURNING id INTO v_lesson_id;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM public.lesson_content WHERE lesson_id = v_lesson_id) THEN
          INSERT INTO public.lesson_content(lesson_id, content_type, title, body, order_index)
          VALUES (v_lesson_id, 'dialogue', v_label || ' scenario',
            'A: Can you explain the ' || v_terms[((v_lesson_idx - 1) % 3) + 1] || '? B: Yes. In this ' || lower(v_label) || ' context, it helps us communicate precisely and respectfully.', 1);
        END IF;

        FOR v_ex_idx IN 1..3 LOOP
          IF NOT EXISTS (SELECT 1 FROM public.exercises WHERE lesson_id = v_lesson_id AND order_index = v_ex_idx) THEN
            v_term := v_terms[((v_lesson_idx + v_ex_idx - 2) % 3) + 1];
            INSERT INTO public.exercises(lesson_id, skill_area, exercise_type, prompt, instruction, learning_objective, correct_answer, explanation, cefr_level, difficulty, order_index)
            VALUES (v_lesson_id,
              CASE v_ex_idx WHEN 1 THEN 'vocabulary' WHEN 2 THEN 'reading' ELSE 'speaking' END,
              CASE v_ex_idx WHEN 1 THEN 'multiple_choice' WHEN 2 THEN 'fill_blank' ELSE 'speaking_prompt' END,
              CASE v_ex_idx WHEN 1 THEN 'Which term is essential in ' || lower(v_label) || '?'
                WHEN 2 THEN 'Complete the professional sentence: The team documented the ____.'
                ELSE 'Respond clearly in English: explain how you would use "' || v_term || '" in this field.' END,
              CASE v_ex_idx WHEN 1 THEN 'Choose the field-specific word.' WHEN 2 THEN 'Type the missing term.' ELSE 'Write one field-specific sentence.' END,
              'Use relevant ' || lower(v_label) || ' vocabulary in context.', v_term,
              'This term is used in ' || lower(v_label) || ' communication. Connect it to the scenario before continuing.', 'A1', 1 + v_unit_idx / 4, v_ex_idx)
            RETURNING id INTO v_ex_id;
            IF v_ex_idx = 1 THEN
              INSERT INTO public.exercise_options(exercise_id, option_text, is_correct, order_index) VALUES
                (v_ex_id, v_term, TRUE, 1), (v_ex_id, 'schedule', FALSE, 2), (v_ex_id, 'weather', FALSE, 3), (v_ex_id, 'neighborhood', FALSE, 4);
            END IF;
          END IF;
        END LOOP;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_curriculum_units_field ON public.curriculum_units(language_id, learning_field_code, is_published);
CREATE INDEX IF NOT EXISTS idx_lessons_field_catalog ON public.lessons(language_id, learning_field_code, is_catalog_template, is_published);
