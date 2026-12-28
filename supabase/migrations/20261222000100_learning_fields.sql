-- Persist a learner's professional pathway independently from language.
ALTER TABLE public.user_language_profiles ADD COLUMN IF NOT EXISTS learning_field_code VARCHAR(32) NOT NULL DEFAULT 'general';
ALTER TABLE public.user_language_profiles DROP CONSTRAINT IF EXISTS user_language_profiles_learning_field_code_check;
ALTER TABLE public.user_language_profiles ADD CONSTRAINT user_language_profiles_learning_field_code_check CHECK (learning_field_code IN ('general','business','medical','software','cybersecurity','legal','finance','tourism','aviation','engineering','academic','hospitality'));
