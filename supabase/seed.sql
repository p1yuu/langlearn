-- LangLearn V1 — Seed Data (Idempotent)

-- 1. Languages (5 initial launch languages; interface localization kept separate from learning support)
INSERT INTO public.languages (code, name, native_name, is_interface_supported, is_learning_supported, content_status, available_levels, sort_order)
VALUES
  ('en', 'English', 'English', TRUE, TRUE, 'full', ARRAY['A1','A2','B1','B2','C1','C2'], 1),
  ('de', 'German', 'Deutsch', TRUE, TRUE, 'partial', ARRAY['A1','A2','B1','B2'], 2),
  ('es', 'Spanish', 'Español', TRUE, TRUE, 'partial', ARRAY['A1','A2','B1','B2'], 3),
  ('fr', 'French', 'Français', TRUE, TRUE, 'partial', ARRAY['A1','A2','B1'], 4),
  ('tr', 'Turkish', 'Türkçe', TRUE, TRUE, 'ai_dynamic', ARRAY['A1','A2','B1'], 5)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  native_name = EXCLUDED.native_name,
  is_interface_supported = EXCLUDED.is_interface_supported,
  is_learning_supported = EXCLUDED.is_learning_supported,
  content_status = EXCLUDED.content_status,
  available_levels = EXCLUDED.available_levels,
  sort_order = EXCLUDED.sort_order;

-- 2. CEFR Levels (A1 - C2)
INSERT INTO public.language_levels (code, rank, title, description)
VALUES
  ('A1', 1, 'Beginner', 'Understands and uses familiar everyday expressions and very basic phrases.'),
  ('A2', 2, 'Elementary', 'Communicates in simple and routine tasks requiring a direct exchange of information.'),
  ('B1', 3, 'Intermediate', 'Deals with most situations likely to arise while travelling and describes experiences.'),
  ('B2', 4, 'Upper Intermediate', 'Interacts with a degree of fluency and spontaneity with native speakers.'),
  ('C1', 5, 'Advanced', 'Expresses ideas fluently and spontaneously without much obvious searching for expressions.'),
  ('C2', 6, 'Mastery', 'Understands with ease virtually everything heard or read and summarizes complex information.')
ON CONFLICT (code) DO UPDATE SET
  rank = EXCLUDED.rank,
  title = EXCLUDED.title,
  description = EXCLUDED.description;

-- 3. Learning Goals
INSERT INTO public.learning_goals (slug, title, description, recommended_minutes_per_day, sort_order)
VALUES
  ('daily_conversation', 'Daily Conversation', 'Speak naturally in everyday social situations and casual chats.', 15, 1),
  ('career', 'Career & Business', 'Master professional vocabulary, meetings, emails, and presentations.', 20, 2),
  ('travel', 'Travel & Culture', 'Navigate airports, hotels, restaurants, and local interactions confidently.', 10, 3),
  ('academic', 'Academic & Exams', 'Build structured grammar, academic reading, and formal writing accuracy.', 30, 4),
  ('relocation', 'Living Abroad', 'Handle housing, healthcare, banking, and daily life in a new country.', 25, 5)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  recommended_minutes_per_day = EXCLUDED.recommended_minutes_per_day,
  sort_order = EXCLUDED.sort_order;

-- 4. Achievements
INSERT INTO public.achievements (code, title, description, category, threshold, xp_reward)
VALUES
  ('first_lesson', 'First Step', 'Complete your very first language lesson.', 'lessons', 1, 25),
  ('lessons_5', 'Momentum Builder', 'Complete 5 lessons in your learning plan.', 'lessons', 5, 50),
  ('streak_3', '3-Day Streak', 'Practice 3 days in a row.', 'streak', 3, 40),
  ('streak_7', 'Weekly Habit', 'Maintain a 7-day learning streak.', 'streak', 7, 100),
  ('placement_verified', 'Calibrated Learner', 'Complete a CEFR placement assessment.', 'assessment', 1, 30),
  ('tutor_chat_5', 'Curious Speaker', 'Exchange 5 messages with the AI Tutor.', 'conversation', 5, 35)
ON CONFLICT (code) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  threshold = EXCLUDED.threshold,
  xp_reward = EXCLUDED.xp_reward;

-- 5. Placement Questions (English, German, Spanish, French, Turkish — A1 to C1/C2 sample bank)
WITH lang AS (
  SELECT id, code FROM public.languages
)
INSERT INTO public.placement_questions (id, language_id, level_code, skill_area, question_type, prompt, passage, options_json, correct_answer, rubric, order_index)
VALUES
  -- English
  ('10000000-0000-0000-0000-000000000101', (SELECT id FROM lang WHERE code='en'), 'A1', 'grammar', 'multiple_choice',
   'Choose the correct form: "She ___ to work every morning."', NULL,
   '["go", "goes", "going", "gone"]'::jsonb, 'goes', 'Third-person singular present simple requires -es.', 1),
  ('10000000-0000-0000-0000-000000000102', (SELECT id FROM lang WHERE code='en'), 'A2', 'vocabulary', 'multiple_choice',
   'Which word means the opposite of "expensive"?', NULL,
   '["cheap", "heavy", "crowded", "early"]'::jsonb, 'cheap', 'Basic antonym recognition.', 2),
  ('10000000-0000-0000-0000-000000000103', (SELECT id FROM lang WHERE code='en'), 'B1', 'reading', 'multiple_choice',
   'According to the note, why was the train delayed?', 'Notice: Due to overnight track maintenance near Central Station, all morning departures will run 15 minutes behind schedule.',
   '["Weather conditions", "Track maintenance", "Driver shortage", "Signal failure"]'::jsonb, 'Track maintenance', 'Direct reading comprehension.', 3),
  ('10000000-0000-0000-0000-000000000104', (SELECT id FROM lang WHERE code='en'), 'B2', 'grammar', 'fill_blank',
   'Complete the conditional: "If I had known earlier, I ___ have joined you."', NULL,
   '[]'::jsonb, 'would', 'Third conditional structure: would + have + past participle.', 4),
  ('10000000-0000-0000-0000-000000000105', (SELECT id FROM lang WHERE code='en'), 'C1', 'writing', 'short_written',
   'Write 2-3 sentences explaining one benefit and one drawback of remote work.', NULL,
   '[]'::jsonb, 'Balanced argument using cohesive devices and accurate grammar.', 'Evaluate coherence, lexical range, and grammatical accuracy.', 5),

  -- German
  ('10000000-0000-0000-0000-000000000201', (SELECT id FROM lang WHERE code='de'), 'A1', 'grammar', 'multiple_choice',
   'Wählen Sie die richtige Form: "Ich ___ aus Berlin."', NULL,
   '["komme", "kommst", "kommt", "kommen"]'::jsonb, 'komme', 'First-person singular present conjugation of kommen.', 1),
  ('10000000-0000-0000-0000-000000000202', (SELECT id FROM lang WHERE code='de'), 'A2', 'vocabulary', 'multiple_choice',
   'Was bedeutet "der Bahnhof" auf Englisch?', NULL,
   '["train station", "airport", "library", "bakery"]'::jsonb, 'train station', 'Everyday travel vocabulary.', 2),
  ('10000000-0000-0000-0000-000000000203', (SELECT id FROM lang WHERE code='de'), 'B1', 'reading', 'multiple_choice',
   'Wann öffnet das Museum sonntags?', 'Hinweis: Das Stadtmuseum ist dienstags bis samstags von 10 bis 18 Uhr geöffnet. Sonntags öffnet es erst um 11 Uhr.',
   '["Um 9 Uhr", "Um 10 Uhr", "Um 11 Uhr", "Es ist geschlossen"]'::jsonb, 'Um 11 Uhr', 'Reading comprehension of opening hours.', 3),
  ('10000000-0000-0000-0000-000000000204', (SELECT id FROM lang WHERE code='de'), 'B2', 'writing', 'short_written',
   'Schreiben Sie 2 Sätze darüber, warum Sie Deutsch lernen.', NULL,
   '[]'::jsonb, 'Clear personal motivation with subordinate clause (weil/da).', 'Check verb-final word order in subordinate clauses.', 4),

  -- Spanish
  ('10000000-0000-0000-0000-000000000301', (SELECT id FROM lang WHERE code='es'), 'A1', 'grammar', 'multiple_choice',
   'Elige la opción correcta: "Nosotros ___ estudiantes."', NULL,
   '["soy", "eres", "somos", "son"]'::jsonb, 'somos', 'First-person plural of ser.', 1),
  ('10000000-0000-0000-0000-000000000302', (SELECT id FROM lang WHERE code='es'), 'A2', 'vocabulary', 'multiple_choice',
   '¿Qué significa "la cuenta" en un restaurante?', NULL,
   '["the menu", "the bill", "the table", "the tip"]'::jsonb, 'the bill', 'Restaurant vocabulary.', 2),
  ('10000000-0000-0000-0000-000000000303', (SELECT id FROM lang WHERE code='es'), 'B1', 'writing', 'short_written',
   'Escribe 2 frases sobre tus planes para el próximo fin de semana.', NULL,
   '[]'::jsonb, 'Future plans using ir a + infinitive or future tense.', 'Check verb conjugation and prepositions.', 3),

  -- French
  ('10000000-0000-0000-0000-000000000401', (SELECT id FROM lang WHERE code='fr'), 'A1', 'grammar', 'multiple_choice',
   'Choisissez la bonne forme : "J''___ un café, s''il vous plaît."', NULL,
   '["voudrais", "voulons", "voulez", "veux"]'::jsonb, 'voudrais', 'Polite request with conditional.', 1),
  ('10000000-0000-0000-0000-000000000402', (SELECT id FROM lang WHERE code='fr'), 'A2', 'vocabulary', 'multiple_choice',
   'Que signifie "la gare" ?', NULL,
   '["the train station", "the hospital", "the school", "the market"]'::jsonb, 'the train station', 'Core travel noun.', 2),
  ('10000000-0000-0000-0000-000000000403', (SELECT id FROM lang WHERE code='fr'), 'B1', 'writing', 'short_written',
   'Écrivez 2 phrases pour décrire votre routine du matin.', NULL,
   '[]'::jsonb, 'Reflexive verbs (se lever, se préparer) in present tense.', 'Check reflexive pronouns and agreement.', 3),

  -- Turkish
  ('10000000-0000-0000-0000-000000000501', (SELECT id FROM lang WHERE code='tr'), 'A1', 'grammar', 'multiple_choice',
   'Doğru eki seçin: "Ben okula ___." (I am going to school)', NULL,
   '["gidiyorum", "gidiyorsun", "gidiyor", "gidiyoruz"]'::jsonb, 'gidiyorum', 'First-person singular present continuous.', 1),
  ('10000000-0000-0000-0000-000000000502', (SELECT id FROM lang WHERE code='tr'), 'A2', 'vocabulary', 'multiple_choice',
   '"Havalimanı" kelimesinin anlamı nedir?', NULL,
   '["airport", "harbor", "library", "pharmacy"]'::jsonb, 'airport', 'Travel vocabulary.', 2),
  ('10000000-0000-0000-0000-000000000503', (SELECT id FROM lang WHERE code='tr'), 'B1', 'writing', 'short_written',
   'Hafta sonu neler yapmayı sevdiğinizi 2 cümleyle yazın.', NULL,
   '[]'::jsonb, 'Clear sentences with accurate suffix harmony and verb tense.', 'Check vowel harmony and case suffixes.', 3)
ON CONFLICT (id) DO NOTHING;

-- 6. Starter Vocabulary Catalog
WITH lang AS (
  SELECT id, code FROM public.languages
)
INSERT INTO public.vocabulary (language_id, level_code, term, translation_en, part_of_speech, phonetic, example_sentence, example_translation)
VALUES
  ((SELECT id FROM lang WHERE code='en'), 'A1', 'schedule', 'plan / timetable', 'noun', '/ˈʃedjuːl/', 'My morning schedule is very busy.', 'Sabah programım çok yoğun.'),
  ((SELECT id FROM lang WHERE code='en'), 'B1', 'reliable', 'dependable', 'adjective', '/rɪˈlaɪəbl/', 'We need a reliable internet connection.', 'Güvenilir bir internet bağlantısına ihtiyacımız var.'),
  ((SELECT id FROM lang WHERE code='de'), 'A1', 'die Entscheidung', 'the decision', 'noun', '/ɛntˈʃaɪ̯dʊŋ/', 'Das ist eine gute Entscheidung.', 'That is a good decision.'),
  ((SELECT id FROM lang WHERE code='de'), 'A2', 'vereinbaren', 'to arrange / agree on', 'verb', '/fɛɐ̯ˈʔaɪ̯nbaːʁən/', 'Können wir einen Termin vereinbaren?', 'Can we arrange an appointment?'),
  ((SELECT id FROM lang WHERE code='es'), 'A1', 'aprender', 'to learn', 'verb', '/apɾenˈdeɾ/', 'Quiero aprender español rápido.', 'I want to learn Spanish quickly.'),
  ((SELECT id FROM lang WHERE code='fr'), 'A1', 'comprendre', 'to understand', 'verb', '/kɔ̃.pʁɑ̃dʁ/', 'Je commence à comprendre le français.', 'I am starting to understand French.'),
  ((SELECT id FROM lang WHERE code='tr'), 'A1', 'günlük', 'daily', 'adjective', '/ɟynˈlyc/', 'Günlük pratik yapmak çok önemli.', 'Practicing daily is very important.')
ON CONFLICT (language_id, term) DO NOTHING;
-- Migration: 20261209001400_v1_1_english_a1_c2_curriculum_seed.sql
-- Purpose: Validated English A1-C2 Curriculum across all 6 CEFR levels and 7 learning domains,
--          plus IELTS/TOEFL exam-prep pathways with explicit non-official disclaimers.

-- 1. Exam-prep & general learning goals
INSERT INTO public.learning_goals (slug, title, description, recommended_minutes_per_day, sort_order, pathway_type, exam_disclaimer)
VALUES
  ('ielts_prep', 'IELTS Preparation', 'Academic reading, structured essay writing, and speaking coherence practice.', 30, 6, 'exam_prep',
   'Preparation pathway only. Practice scores are automated estimates and do not represent an official IELTS band score.'),
  ('toefl_prep', 'TOEFL Preparation', 'Integrated academic comprehension, formal grammar, and structured speaking.', 30, 7, 'exam_prep',
   'Preparation pathway only. Practice scores are automated estimates and do not represent an official TOEFL iBT score.')
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  pathway_type = EXCLUDED.pathway_type,
  exam_disclaimer = EXCLUDED.exam_disclaimer;

-- 2. English A1-C2 Curriculum Units, Learning Objectives, Lessons, Content, Exercises & Rich Vocabulary
DO $$
DECLARE
  v_en_id UUID;
  v_u_a1_gram UUID := '20000000-0000-0000-0000-000000000001';
  v_u_a1_func UUID := '20000000-0000-0000-0000-000000000002';
  v_u_a2_gram UUID := '20000000-0000-0000-0000-000000000003';
  v_u_b1_read UUID := '20000000-0000-0000-0000-000000000004';
  v_u_b2_writ UUID := '20000000-0000-0000-0000-000000000005';
  v_u_c1_list UUID := '20000000-0000-0000-0000-000000000006';
  v_u_c2_spkg UUID := '20000000-0000-0000-0000-000000000007';

  v_l_a1_1 UUID := '30000000-0000-0000-0000-000000000001';
  v_l_a1_2 UUID := '30000000-0000-0000-0000-000000000002';
  v_l_a2_1 UUID := '30000000-0000-0000-0000-000000000003';
  v_l_b1_1 UUID := '30000000-0000-0000-0000-000000000004';
  v_l_b2_1 UUID := '30000000-0000-0000-0000-000000000005';
  v_l_c1_1 UUID := '30000000-0000-0000-0000-000000000006';
  v_l_c2_1 UUID := '30000000-0000-0000-0000-000000000007';

  v_ex_a1_mc UUID := '40000000-0000-0000-0000-000000000001';
  v_ex_a1_fb UUID := '40000000-0000-0000-0000-000000000002';
  v_ex_a2_so UUID := '40000000-0000-0000-0000-000000000003';
  v_ex_b1_ec UUID := '40000000-0000-0000-0000-000000000004';
  v_ex_b2_wr UUID := '40000000-0000-0000-0000-000000000005';
  v_ex_c1_li UUID := '40000000-0000-0000-0000-000000000006';
  v_ex_c2_sp UUID := '40000000-0000-0000-0000-000000000007';
BEGIN
  SELECT id INTO v_en_id FROM public.languages WHERE code = 'en';

  -- Curriculum Units across A1-C2 and all 7 domains
  INSERT INTO public.curriculum_units (id, language_id, level_code, domain, title, description, order_index)
  VALUES
    (v_u_a1_gram, v_en_id, 'A1', 'grammar', 'Present Simple & Core Verb To Be', 'Build accurate foundational statements and questions.', 1),
    (v_u_a1_func, v_en_id, 'A1', 'functional_communication', 'Everyday Introductions & Polite Requests', 'Greet people, order items, and ask basic questions.', 2),
    (v_u_a2_gram, v_en_id, 'A2', 'grammar', 'Past Simple & Everyday Sequencing', 'Narrate past events clearly using regular and irregular verbs.', 3),
    (v_u_b1_read, v_en_id, 'B1', 'reading', 'Workplace & Travel Comprehension', 'Analyze practical articles, notices, and main ideas.', 4),
    (v_u_b2_writ, v_en_id, 'B2', 'writing', 'Structured Arguments & Professional Emails', 'Write cohesive paragraphs with clear transitions and register.', 5),
    (v_u_c1_list, v_en_id, 'C1', 'listening', 'Nuanced Discussions & Implicit Meaning', 'Follow complex spoken arguments and implied viewpoints.', 6),
    (v_u_c2_spkg, v_en_id, 'C2', 'speaking', 'Precision Rhetoric & Executive Synthesis', 'Articulate nuanced positions with idiomatic accuracy.', 7)
  ON CONFLICT (id) DO NOTHING;

  -- Learning Objectives
  INSERT INTO public.learning_objectives (language_id, level_code, domain, objective_key, title, description)
  VALUES
    (v_en_id, 'A1', 'grammar', 'en_a1_present_simple', 'Present Simple 3rd Person & Routine', 'Use present simple accurately for daily habits and 3rd-person singular.'),
    (v_en_id, 'A1', 'functional_communication', 'en_a1_polite_requests', 'Polite Requests & Greetings', 'Use would like / please / thank you in everyday interactions.'),
    (v_en_id, 'A2', 'grammar', 'en_a2_past_simple', 'Past Simple Narrative Order', 'Form accurate past simple statements with standard word order.'),
    (v_en_id, 'B1', 'reading', 'en_b1_present_perfect_vs_past', 'Present Perfect vs Past Simple', 'Distinguish finished past time from life experience / ongoing relevance.'),
    (v_en_id, 'B2', 'writing', 'en_b2_cohesive_argument', 'Cohesive Argumentation', 'Link contrasting ideas using cohesive devices in structured writing.'),
    (v_en_id, 'C1', 'listening', 'en_c1_inference_listening', 'Listening for Implicit Stance', 'Identify speaker attitude and qualifiers in complex audio scripts.'),
    (v_en_id, 'C2', 'speaking', 'en_c2_nuanced_synthesis', 'Nuanced Spoken Synthesis', 'Deliver concise, high-register spoken summaries with hedging.')
  ON CONFLICT (language_id, objective_key) DO NOTHING;

  -- Catalog Lessons (A1 -> C2)
  INSERT INTO public.lessons (id, language_id, unit_id, level_code, domain, lesson_type, title, objective, estimated_minutes, order_index, is_ai_generated, is_catalog_template, is_published)
  VALUES
    (v_l_a1_1, v_en_id, v_u_a1_gram, 'A1', 'grammar', 'grammar', 'A1: Daily Routines & Present Simple', 'Use present simple verbs accurately with I/you/he/she.', 8, 1, FALSE, TRUE, TRUE),
    (v_l_a1_2, v_en_id, v_u_a1_func, 'A1', 'functional_communication', 'vocabulary', 'A1: Polite Requests at a Cafe', 'Order politely and use everyday courtesy phrases.', 8, 2, FALSE, TRUE, TRUE),
    (v_l_a2_1, v_en_id, v_u_a2_gram, 'A2', 'grammar', 'grammar', 'A2: Talking About Yesterday', 'Construct past simple sentences with accurate word order.', 10, 3, FALSE, TRUE, TRUE),
    (v_l_b1_1, v_en_id, v_u_b1_read, 'B1', 'reading', 'reading', 'B1: Present Perfect vs. Past Simple', 'Spot and correct tense mismatches in workplace contexts.', 12, 4, FALSE, TRUE, TRUE),
    (v_l_b2_1, v_en_id, v_u_b2_writ, 'B2', 'writing', 'writing', 'B2: Writing Balanced Opinion Paragraphs', 'Write a cohesive paragraph weighing pros and cons.', 15, 5, FALSE, TRUE, TRUE),
    (v_l_c1_1, v_en_id, v_u_c1_list, 'C1', 'listening', 'listening', 'C1: Detecting Hedging & Speaker Stance', 'Interpret nuanced spoken commentary and qualifiers.', 12, 6, FALSE, TRUE, TRUE),
    (v_l_c2_1, v_en_id, v_u_c2_spkg, 'C2', 'speaking', 'speaking', 'C2: Executive Summary & Persuasion', 'Synthesize complex trade-offs fluently in spoken English.', 15, 7, FALSE, TRUE, TRUE)
  ON CONFLICT (id) DO NOTHING;

  -- Prerequisites chain (A1_2 -> A2_1 -> B1_1 -> B2_1 -> C1_1 -> C2_1)
  INSERT INTO public.lesson_prerequisites (lesson_id, prerequisite_lesson_id)
  VALUES
    (v_l_a1_2, v_l_a1_1),
    (v_l_a2_1, v_l_a1_1),
    (v_l_b1_1, v_l_a2_1),
    (v_l_b2_1, v_l_b1_1),
    (v_l_c1_1, v_l_b2_1),
    (v_l_c2_1, v_l_c1_1)
  ON CONFLICT (lesson_id, prerequisite_lesson_id) DO NOTHING;

  -- Lesson Contents
  INSERT INTO public.lesson_content (lesson_id, content_type, title, body, translation, order_index)
  VALUES
    (v_l_a1_1, 'grammar_rule', 'Present Simple Rule', 'Use the base verb for I/you/we/they (I work), and add -s or -es for he/she/it (She works, He goes).', NULL, 1),
    (v_l_a1_2, 'dialogue', 'At the Cafe', 'A: Good morning! What would you like? B: I would like a coffee, please.', NULL, 1),
    (v_l_a2_1, 'explanation', 'Past Simple Word Order', 'English statements follow Subject + Past Verb + Object + Time (We visited the museum yesterday).', NULL, 1),
    (v_l_b1_1, 'reading_passage', 'Project Update', 'Our team has completed the design phase, and yesterday we sent the prototype to the client.', NULL, 1),
    (v_l_b2_1, 'tip', 'Cohesive Connectors', 'Use "However", "On the other hand", and "Consequently" to signal logical relationships.', NULL, 1),
    (v_l_c1_1, 'audio_script', 'Policy Briefing', 'While the proposal ostensibly reduces overhead, it arguably overlooks long-term retention risks.', NULL, 1),
    (v_l_c2_1, 'explanation', 'Precision Hedging', 'At C2, balance decisiveness with nuance: "Notwithstanding short-term volatility, the structural thesis holds."', NULL, 1)
  ON CONFLICT DO NOTHING;

  -- Exercises covering deterministic + AI-evaluated types
  INSERT INTO public.exercises (id, lesson_id, skill_area, exercise_type, prompt, instruction, learning_objective, correct_answer, explanation, cefr_level, difficulty, order_index)
  VALUES
    (v_ex_a1_mc, v_l_a1_1, 'grammar', 'multiple_choice',
     'Choose the correct verb: "My brother ___ to work by train."', 'Select the right present simple form.',
     'en_a1_present_simple', 'goes', 'Third-person singular (my brother = he) takes -es: goes.', 'A1', 1, 1),
    (v_ex_a1_fb, v_l_a1_1, 'vocabulary', 'fill_blank',
     'Complete the sentence: "I drink ___ every morning." (coffee)', 'Type the missing noun.',
     'en_a1_present_simple', 'coffee', '"coffee" completes the everyday morning routine.', 'A1', 1, 2),
    (v_ex_a2_so, v_l_a2_1, 'grammar', 'sentence_order',
     'Order the words into a correct past sentence: "yesterday / visited / we / museum / the"', 'Write the complete sentence.',
     'en_a2_past_simple', 'We visited the museum yesterday', 'Subject + verb + object + time expression.', 'A2', 2, 1),
    (v_ex_b1_ec, v_l_b1_1, 'grammar', 'error_correction',
     'Correct the tense error: "I have seen that movie last week."', 'Rewrite the sentence accurately.',
     'en_b1_present_perfect_vs_past', 'I saw that movie last week.', 'Specific finished time ("last week") requires Past Simple, not Present Perfect.', 'B1', 3, 1),
    (v_ex_b2_wr, v_l_b2_1, 'writing', 'writing_prompt',
     'Write 3 sentences comparing remote work and office work using a contrast connector.', 'Write a cohesive mini-paragraph.',
     'en_b2_cohesive_argument', 'Remote work increases flexibility; however, in-person collaboration can strengthen team alignment.', 'Use contrast connectors accurately.', 'B2', 3, 1),
    (v_ex_c1_li, v_l_c1_1, 'listening', 'listening_comprehension',
     'In the briefing ("While the proposal ostensibly reduces overhead, it arguably overlooks long-term retention risks"), what is the speaker''s stance?', 'Choose the best interpretation.',
     'en_c1_inference_listening', 'Cautiously skeptical of unexamined long-term risks', '"Ostensibly" and "arguably overlooks" signal skepticism.', 'C1', 4, 1),
    (v_ex_c2_sp, v_l_c2_1, 'speaking', 'speaking_prompt',
     'Summarize in 2-3 spoken sentences why adaptability matters more than rote memorization in modern careers.', 'Speak or type your response.',
     'en_c2_nuanced_synthesis', 'Adaptability enables professionals to transfer core principles across rapidly evolving tools and contexts.', 'Demonstrate concise synthesis and formal register.', 'C2', 5, 1)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.exercise_options (exercise_id, option_text, is_correct, order_index)
  VALUES
    (v_ex_a1_mc, 'go', FALSE, 1),
    (v_ex_a1_mc, 'goes', TRUE, 2),
    (v_ex_a1_mc, 'going', FALSE, 3),
    (v_ex_a1_mc, 'is go', FALSE, 4),
    (v_ex_c1_li, 'Fully enthusiastic about immediate savings', FALSE, 1),
    (v_ex_c1_li, 'Cautiously skeptical of unexamined long-term risks', TRUE, 2),
    (v_ex_c1_li, 'Indifferent to financial outcomes', FALSE, 3)
  ON CONFLICT DO NOTHING;

  -- Rich Vocabulary Items across A1-C2
  INSERT INTO public.vocabulary (language_id, level_code, term, translation_en, definition, contextual_usage, part_of_speech, phonetic, example_sentence, example_translation, synonyms_json, common_mistakes_json, difficulty)
  VALUES
    (v_en_id, 'A1', 'commute', 'travel to work', 'To travel regularly between home and work or school.', 'Everyday work routine', 'verb', '/kəˈmjuːt/', 'I commute to the office by train.', 'İşe trenle gidip geliyorum.', '["travel"]'::jsonb, '["Saying commute to home instead of commute home"]'::jsonb, 1),
    (v_en_id, 'A2', 'itinerary', 'travel plan', 'A planned route or schedule for a journey.', 'Travel planning', 'noun', '/aɪˈtɪnəreri/', 'We reviewed our itinerary before the flight.', 'Uçuştan önce seyahat planımızı gözden geçirdik.', '["schedule","route"]'::jsonb, '["Misspelling as itinery"]'::jsonb, 2),
    (v_en_id, 'B1', 'collaborate', 'work together', 'To work jointly with others on an activity or project.', 'Teamwork and meetings', 'verb', '/kəˈlæbəreɪt/', 'Engineers and designers collaborate closely.', 'Mühendisler ve tasarımcılar yakın iş birliği yapar.', '["cooperate","partner"]'::jsonb, '["Using collaborate someone instead of collaborate with someone"]'::jsonb, 3),
    (v_en_id, 'B2', 'nevertheless', 'however / in spite of that', 'In spite of that; notwithstanding; all the same.', 'Formal contrast in writing', 'adverb', '/ˌnevərðəˈles/', 'The deadline was tight; nevertheless, we delivered on time.', 'Süre dardı; yine de zamanında teslim ettik.', '["however","nonetheless"]'::jsonb, '["Joining two independent clauses with only a comma before nevertheless"]'::jsonb, 3),
    (v_en_id, 'C1', 'ostensibly', 'apparently / on the surface', 'Stated or appearing to be true, though not necessarily so.', 'Analytical reading & critique', 'adverb', '/ɒˈstensəbli/', 'The policy was ostensibly designed to simplify onboarding.', 'Politika görünüşte işe alımı basitleştirmek için tasarlanmıştı.', '["apparently","seemingly"]'::jsonb, '["Confusing ostensibly with obviously"]'::jsonb, 4),
    (v_en_id, 'C2', 'ubiquitous', 'found everywhere', 'Present, appearing, or found everywhere.', 'Academic & executive discourse', 'adjective', '/juːˈbɪkwɪtəs/', 'Cloud computing has become ubiquitous in enterprise software.', 'Bulut bilişim kurumsal yazılımda her yerde bulunur hale geldi.', '["omnipresent","pervasive"]'::jsonb, '["Using with redundant modifiers like very ubiquitous"]'::jsonb, 5)
  ON CONFLICT (language_id, term) DO UPDATE SET
    definition = EXCLUDED.definition,
    contextual_usage = EXCLUDED.contextual_usage,
    synonyms_json = EXCLUDED.synonyms_json,
    common_mistakes_json = EXCLUDED.common_mistakes_json,
    difficulty = EXCLUDED.difficulty;
END $$;
