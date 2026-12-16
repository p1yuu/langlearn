-- Reversible rollback script for LangLearn V1 + V1.1 + V1.2 migrations (reverse order)

DROP FUNCTION IF EXISTS public.is_lesson_unlocked_for_user(UUID, UUID);
DROP TABLE IF EXISTS public.content_validation_reports CASCADE;
DROP VIEW IF EXISTS public.exercise_options_public;
DROP VIEW IF EXISTS public.exercises_public;
DROP VIEW IF EXISTS public.placement_questions_public;
DROP FUNCTION IF EXISTS public.log_ai_cost(UUID, NUMERIC);
DROP FUNCTION IF EXISTS public.is_lesson_accessible(UUID, UUID);
DROP FUNCTION IF EXISTS public.consume_ai_quota(UUID, INTEGER);

DROP TABLE IF EXISTS public.speaking_sessions CASCADE;
DROP TABLE IF EXISTS public.writing_evaluations CASCADE;
DROP TABLE IF EXISTS public.writing_submissions CASCADE;
DROP TABLE IF EXISTS public.lesson_prerequisites CASCADE;
DROP TABLE IF EXISTS public.curriculum_units CASCADE;
DROP TABLE IF EXISTS public.learning_recommendations CASCADE;
DROP TABLE IF EXISTS public.vocabulary_review_history CASCADE;
DROP TABLE IF EXISTS public.student_mistakes CASCADE;
DROP TABLE IF EXISTS public.skill_mastery CASCADE;
DROP TABLE IF EXISTS public.learning_objectives CASCADE;
DROP FUNCTION IF EXISTS public.record_lesson_completion(UUID, NUMERIC, INTEGER, INTEGER);

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

DROP TABLE IF EXISTS public.usage_limits CASCADE;
DROP TABLE IF EXISTS public.subscriptions CASCADE;
DROP TABLE IF EXISTS public.ai_messages CASCADE;
DROP TABLE IF EXISTS public.ai_conversations CASCADE;

DROP TABLE IF EXISTS public.user_weak_areas CASCADE;
DROP TABLE IF EXISTS public.user_vocabulary CASCADE;
DROP TABLE IF EXISTS public.vocabulary CASCADE;

DROP TABLE IF EXISTS public.exercise_attempts CASCADE;
DROP TABLE IF EXISTS public.user_lesson_progress CASCADE;
DROP TABLE IF EXISTS public.exercise_options CASCADE;
DROP TABLE IF EXISTS public.exercises CASCADE;
DROP TABLE IF EXISTS public.lesson_content CASCADE;
DROP TABLE IF EXISTS public.lessons CASCADE;
DROP TABLE IF EXISTS public.learning_modules CASCADE;
DROP TABLE IF EXISTS public.learning_paths CASCADE;

DROP TABLE IF EXISTS public.placement_answers CASCADE;
DROP TABLE IF EXISTS public.placement_questions CASCADE;
DROP TABLE IF EXISTS public.placement_tests CASCADE;

DROP TABLE IF EXISTS public.user_achievements CASCADE;
DROP TABLE IF EXISTS public.learning_streaks CASCADE;
DROP TABLE IF EXISTS public.user_language_profiles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

DROP TABLE IF EXISTS public.achievements CASCADE;
DROP TABLE IF EXISTS public.learning_goals CASCADE;
DROP TABLE IF EXISTS public.language_levels CASCADE;
DROP TABLE IF EXISTS public.languages CASCADE;

DROP FUNCTION IF EXISTS public.is_lesson_owner(UUID, UUID);
DROP FUNCTION IF EXISTS public.set_updated_at();
