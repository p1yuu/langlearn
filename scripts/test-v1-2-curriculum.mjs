import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const ANON_KEY =
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const FN_BASE = `${SUPABASE_URL}/functions/v1`;

async function callFn(name, token, body, method = 'POST') {
  const res = await fetch(`${FN_BASE}/${name}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      apikey: ANON_KEY,
    },
    ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function run() {
  console.log('--- Running LangLearn V1.2 Curriculum, Mastery Gate & AI Teacher Readiness E2E Tests ---');
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const c = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { data: signUp, error: suErr } = await c.auth.signUp({
    email: `v12_${Date.now()}@langlearn.local`,
    password: 'StrongPassword123!',
    options: { data: { display_name: 'V1.2 Learner' } },
  });
  assert.ifError(suErr);
  const token = signUp.session.access_token;
  const userId = signUp.user.id;
  const authed = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });

  const L_A1_1 = '60000000-0000-0000-0000-000000000101';
  const L_A1_2 = '60000000-0000-0000-0000-000000000102';

  // 1. Content validation report is readable, but authenticated user cannot mutate it
  const { data: reports } = await authed.from('content_validation_reports').select('passed, total_units');
  assert.ok(reports.length >= 1 && reports[0].passed === true);
  const { error: mutRepErr } = await authed.from('content_validation_reports').insert({ language_code: 'en' });
  assert.ok(mutRepErr, 'Authenticated user must not insert content_validation_reports');

  // 2. Mastery-gated progression: L_A1_2 is locked until L_A1_1 is completed with score >= 70
  const { data: unlockedBefore } = await authed.rpc('is_lesson_unlocked_for_user', {
    p_lesson_id: L_A1_2,
    p_user_id: userId,
  });
  assert.equal(unlockedBefore, false, 'A1 Unit 2 must be locked before Unit 1 is passed');

  // Completing L_A1_1 with failing score (50%) MUST keep L_A1_2 locked!
  await authed.rpc('record_lesson_completion', {
    p_lesson_id: L_A1_1,
    p_score: 50,
    p_xp_earned: 10,
    p_minutes_practiced: 5,
  });
  const { data: unlockedAfterFail } = await authed.rpc('is_lesson_unlocked_for_user', {
    p_lesson_id: L_A1_2,
    p_user_id: userId,
  });
  assert.equal(unlockedAfterFail, false, 'Students must not advance with score < 70%');

  // Completing L_A1_1 with passing score (85%) unlocks L_A1_2!
  await authed.rpc('record_lesson_completion', {
    p_lesson_id: L_A1_1,
    p_score: 85,
    p_xp_earned: 30,
    p_minutes_practiced: 8,
  });
  const { data: unlockedAfterPass } = await authed.rpc('is_lesson_unlocked_for_user', {
    p_lesson_id: L_A1_2,
    p_user_id: userId,
  });
  assert.equal(unlockedAfterPass, true, 'Score >= 70% must unlock dependent lesson');

  // 3. Deterministic grading of word_ordering & sentence_transformation
  const wordOrderRes = await callFn('answer-evaluate', token, {
    exerciseId: '70000000-0000-0000-0000-000000000102',
    userAnswer: 'Where are you from?',
  });
  assert.equal(wordOrderRes.status, 200);
  assert.equal(wordOrderRes.json.gradedBy, 'deterministic');
  assert.equal(wordOrderRes.json.evaluation.isCorrect, true);

  // 4. AI Teacher 2.0 readiness guard (A1 student asking for C2 inversion)
  const readinessRes = await callFn('ai-tutor', token, {
    languageCode: 'en',
    mode: 'explain',
    message: 'Teach me C2 negative inversion right now.',
  });
  assert.equal(readinessRes.status, 200);
  assert.ok(
    readinessRes.json.reply.reply.toLowerCase().includes('readiness'),
    'AI Teacher should bridge readiness for out-of-level A1 request'
  );

  await admin.auth.admin.deleteUser(userId);
  console.log('ALL V1.2 CURRICULUM, MASTERY GATE & AI READINESS E2E TESTS PASSED.');
}

run().catch((err) => {
  console.error('V1.2 E2E Test Failed:', err);
  process.exit(1);
});
