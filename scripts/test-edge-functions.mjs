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
  console.log('--- Running Edge Functions & AI Engine E2E Tests (Mock AI Mode) ---');
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Unauthenticated request MUST return 401
  const unauth = await callFn('ai-tutor', null, { languageCode: 'en', mode: 'tutor', message: 'Hi' });
  assert.equal(unauth.status, 401, 'Unauthenticated AI call must return 401');

  // 2. Create test user
  const email = `e2e_${Date.now()}@langlearn.local`;
  const client = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { data: signUp, error: signUpErr } = await client.auth.signUp({
    email,
    password: 'TestPassword123!',
    options: { data: { display_name: 'E2E Learner' } },
  });
  assert.ifError(signUpErr);
  const token = signUp.session.access_token;
  const userId = signUp.user.id;

  // 3. Placement Assessment
  const qRes = await callFn(
    'placement-assess',
    token,
    {
      languageCode: 'en',
      answers: [
        { questionId: '10000000-0000-0000-0000-000000000101', userResponse: 'goes' },
        { questionId: '10000000-0000-0000-0000-000000000102', userResponse: 'cheap' },
        { questionId: '10000000-0000-0000-0000-000000000103', userResponse: 'Track maintenance' },
        { questionId: '10000000-0000-0000-0000-000000000104', userResponse: 'would' },
        {
          questionId: '10000000-0000-0000-0000-000000000105',
          userResponse: 'Remote work saves commuting time, however it can reduce spontaneous team collaboration.',
        },
      ],
    },
    'POST'
  );
  assert.equal(qRes.status, 200, `placement-assess failed: ${JSON.stringify(qRes.json)}`);
  assert.ok(qRes.json.assessment.estimatedLevel, 'Expected preliminary estimatedLevel in placement assessment');

  // 4. Personalized Curriculum Generation
  const currRes = await callFn('curriculum-generate', token, {
    languageCode: 'en',
    goalSlug: 'career',
    currentLevel: qRes.json.assessment.estimatedLevel,
    dailyMinutes: 20,
  });
  assert.equal(currRes.status, 200, `curriculum-generate failed: ${JSON.stringify(currRes.json)}`);
  assert.ok(currRes.json.modules.length >= 2, 'Expected >= 2 generated modules');
  const firstLessonId = currRes.json.modules[0].lessons[0].id;

  // 5. Lesson Generation & Caching
  const lessonRes = await callFn('lesson-generate', token, { lessonId: firstLessonId });
  assert.equal(lessonRes.status, 200, `lesson-generate failed: ${JSON.stringify(lessonRes.json)}`);
  assert.ok(lessonRes.json.exercises.length >= 3, 'Expected >= 3 generated exercises');
  const firstExId = lessonRes.json.exercises[0].id;
  const firstCorrect = lessonRes.json.exercises[0].correct_answer;

  // 6. Answer Evaluation (Correct & Incorrect)
  const evalCorrect = await callFn('answer-evaluate', token, {
    exerciseId: firstExId,
    userAnswer: firstCorrect,
  });
  assert.equal(evalCorrect.status, 200);
  assert.equal(evalCorrect.json.evaluation.isCorrect, true);

  const evalWrong = await callFn('answer-evaluate', token, {
    exerciseId: firstExId,
    userAnswer: 'completely wrong answer',
  });
  assert.equal(evalWrong.status, 200);
  assert.equal(evalWrong.json.evaluation.isCorrect, false);

  // 7. AI Tutor Conversation
  const tutorRes = await callFn('ai-tutor', token, {
    languageCode: 'en',
    mode: 'conversation_practice',
    message: 'I want to practice business meetings.',
  });
  assert.equal(tutorRes.status, 200, `ai-tutor failed: ${JSON.stringify(tutorRes.json)}`);
  assert.ok(tutorRes.json.conversationId);
  assert.ok(tutorRes.json.reply.reply);

  // 8. Account Usage Quota Check
  const usageRes = await callFn('account-usage', token, undefined, 'GET');
  assert.equal(usageRes.status, 200);
  assert.ok(usageRes.json.usage.daily_ai_requests_used >= 4, 'Quota usage should increment for AI calls (objective grading is deterministic)');

  await admin.auth.admin.deleteUser(userId);
  console.log('ALL EDGE FUNCTION & AI E2E TESTS PASSED.');
}

run().catch((err) => {
  console.error('Edge Function E2E Test Failed:', err);
  process.exit(1);
});
