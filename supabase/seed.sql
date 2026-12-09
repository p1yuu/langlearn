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
