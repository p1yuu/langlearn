import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const email = 'investor-demo@langlearn.local';
const password = 'LangLearnDemo2026!';

const { data: existing } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
let user = existing.users.find((candidate) => candidate.email === email);
if (!user) {
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: 'Investor Demo Learner' } });
  if (created.error) throw created.error;
  user = created.data.user;
}
if (!user) throw new Error('Unable to create demo user');

const [{ data: language }, { data: goal }] = await Promise.all([
  admin.from('languages').select('id').eq('code', 'en').single(),
  admin.from('learning_goals').select('id').eq('slug', 'career').single(),
]);
if (!language) throw new Error('English language seed is missing');
await admin.from('profiles').upsert({ id: user.id, display_name: 'Investor Demo Learner', interface_language_code: 'en', daily_goal_minutes: 15, onboarding_completed: true });
await admin.from('learning_streaks').upsert({ user_id: user.id, current_streak: 3, longest_streak: 5, total_xp: 240, total_lessons_completed: 2, last_activity_date: new Date().toISOString().slice(0, 10) });
await admin.from('user_language_profiles').upsert({ user_id: user.id, language_id: language.id, goal_id: goal?.id ?? null, current_level_code: 'A2', target_level_code: 'B1', daily_target_minutes: 15, is_active: true, learning_field_code: 'general' }, { onConflict: 'user_id,language_id' });
console.log(JSON.stringify({ email, password, userId: user.id, isolated: true }, null, 2));
