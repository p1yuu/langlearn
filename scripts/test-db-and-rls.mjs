import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const ANON_KEY =
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

function makeClient(token) {
  return createClient(SUPABASE_URL, ANON_KEY, {
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function run() {
  console.log('--- Running Database & RLS Integration Tests ---');
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Seed data integrity check
  const anon = makeClient();
  const { data: langs, error: langErr } = await anon.from('languages').select('code, content_status');
  assert.ifError(langErr);
  assert.equal(langs.length, 5, 'Expected 5 seeded languages');

  // 2. Create User A and User B via Supabase Auth
  const suffix = Date.now();
  const emailA = `usera_${suffix}@langlearn.local`;
  const emailB = `userb_${suffix}@langlearn.local`;
  const password = 'TestPassword123!';

  const { data: signUpA, error: errA } = await makeClient().auth.signUp({
    email: emailA,
    password,
    options: { data: { display_name: 'User A', interface_language_code: 'en' } },
  });
  assert.ifError(errA);
  assert.ok(signUpA.session?.access_token, 'User A should receive a session');

  const { data: signUpB, error: errB } = await makeClient().auth.signUp({
    email: emailB,
    password,
    options: { data: { display_name: 'User B', interface_language_code: 'de' } },
  });
  assert.ifError(errB);
  assert.ok(signUpB.session?.access_token, 'User B should receive a session');

  const userAId = signUpA.user.id;
  const userBId = signUpB.user.id;
  const clientA = makeClient(signUpA.session.access_token);
  const clientB = makeClient(signUpB.session.access_token);

  // 3. Verify handle_new_user bootstrap trigger created profile, streak, subscription, usage_limits
  const { data: profA, error: profErrA } = await clientA.from('profiles').select('*').eq('id', userAId).single();
  assert.ifError(profErrA);
  assert.equal(profA.display_name, 'User A');

  const { data: streakA } = await clientA.from('learning_streaks').select('*').eq('user_id', userAId).single();
  assert.equal(streakA.current_streak, 0);

  const { data: subA } = await clientA.from('subscriptions').select('*').eq('user_id', userAId).single();
  assert.equal(subA.plan_tier, 'free');

  // 4. Verify RLS: User A CANNOT read User B's profile or streak
  const { data: crossProfile } = await clientA.from('profiles').select('*').eq('id', userBId);
  assert.equal(crossProfile.length, 0, 'User A must not read User B profile');

  const { data: crossStreak } = await clientA.from('learning_streaks').select('*').eq('user_id', userBId);
  assert.equal(crossStreak.length, 0, 'User A must not read User B streak');

  // 5. Verify RLS: User A CANNOT mutate administrative catalog or their own usage_limits
  const { error: mutLangErr } = await clientA.from('languages').insert({
    code: 'xx',
    name: 'Fake',
    native_name: 'Fake',
  });
  assert.ok(mutLangErr, 'Authenticated user must not insert into catalog languages');

  const { error: mutQuotaErr } = await clientA
    .from('usage_limits')
    .update({ daily_ai_requests_limit: 99999 })
    .eq('user_id', userAId);
  // Either error or 0 rows updated (RLS blocks update)
  const { data: quotaAfter } = await clientA.from('usage_limits').select('daily_ai_requests_limit').eq('user_id', userAId).single();
  assert.equal(quotaAfter.daily_ai_requests_limit, 30, 'User must not be able to raise their own quota');
  void mutQuotaErr;

  // 6. Verify record_lesson_completion RPC ownership & atomic XP/streak update
  const enLang = langs.find((l) => l.code === 'en');
  const { data: langRow } = await admin.from('languages').select('id').eq('code', 'en').single();
  const { data: pathRow } = await admin
    .from('learning_paths')
    .insert({ user_id: userAId, language_id: langRow.id, target_level_code: 'A1', title: 'Test Path' })
    .select('id')
    .single();
  const { data: modRow } = await admin
    .from('learning_modules')
    .insert({ path_id: pathRow.id, user_id: userAId, level_code: 'A1', title: 'Test Mod', objective: 'Obj' })
    .select('id')
    .single();
  const { data: lessonRow } = await admin
    .from('lessons')
    .insert({
      module_id: modRow.id,
      user_id: userAId,
      language_id: langRow.id,
      level_code: 'A1',
      title: 'Test Lesson',
      objective: 'Obj',
    })
    .select('id')
    .single();

  // User B trying to complete User A's lesson MUST fail
  const { error: crossCompleteErr } = await clientB.rpc('record_lesson_completion', {
    p_lesson_id: lessonRow.id,
    p_score: 100,
    p_xp_earned: 40,
    p_minutes_practiced: 5,
  });
  assert.ok(crossCompleteErr, 'User B must not complete User A lesson');

  // User A completing own lesson succeeds & increments streak/XP
  const { data: rpcRes, error: completeErr } = await clientA.rpc('record_lesson_completion', {
    p_lesson_id: lessonRow.id,
    p_score: 90,
    p_xp_earned: 35,
    p_minutes_practiced: 10,
  });
  assert.ifError(completeErr);
  assert.equal(rpcRes[0].new_streak, 1);
  assert.equal(rpcRes[0].total_xp, 35);
  assert.equal(rpcRes[0].total_lessons_completed, 1);

  // 7. Verify the privacy-conscious leaderboard RPC and non-blocking energy persistence
  const { data: energyAfter } = await clientA.from('learning_streaks').select('energy_points').eq('user_id', userAId).single();
  assert.equal(energyAfter.energy_points, 5, 'New learners should have full focus energy');
  const { data: leaderboard, error: leaderboardErr } = await clientA.rpc('get_learning_leaderboard', { p_limit: 10 });
  assert.ifError(leaderboardErr);
  assert.ok(leaderboard.some((row) => row.is_you), 'Leaderboard should identify the authenticated learner');
  assert.ok(Object.prototype.hasOwnProperty.call(leaderboard[0], 'total_xp'), 'Leaderboard should expose XP');
  assert.equal(Object.prototype.hasOwnProperty.call(leaderboard[0], 'email'), false, 'Leaderboard must not expose email');

  // Cleanup test users
  await admin.auth.admin.deleteUser(userAId);
  await admin.auth.admin.deleteUser(userBId);
  void enLang;
  console.log('ALL DATABASE & RLS TESTS PASSED.');
}

run().catch((err) => {
  console.error('DB/RLS Test Failed:', err);
  process.exit(1);
});
