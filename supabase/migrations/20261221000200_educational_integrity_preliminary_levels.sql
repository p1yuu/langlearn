-- A short placement assessment is evidence for an estimate, not validated CEFR certification.
-- Preserve the raw score and estimated/current level while removing the misleading
-- verified classification from historical short-assessment rows.
update public.placement_tests
set verified_level_code = null
where verified_level_code is not null;

update public.user_language_profiles
set verified_level_code = null
where verified_level_code is not null;
