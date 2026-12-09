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

async function callFn(name, token, body, method = 'POST', query = '') {
  const res = await fetch(`${FN_BASE}/${name}${query}`, {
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
  console.log('--- Running LangLearn V1.1 10-Journey Integration Tests ---');
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const c = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { data: signUp, error: suErr } = await c.auth.signUp({
    email: `v11_${Date.now()}@langlearn.local`,
    password: 'StrongPassword123!',
    options: { data: { display_name: 'V1.1 Learner' } },
  });
  assert.ifError(suErr);
  const token = signUp.session.access_token;
  const userId = signUp.user.id;
  const authed = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });

  // Security: exercises_public hides correct_answer; direct exercises table is blocked
  const { data: directEx } = await authed.from('exercises').select('*').limit(1);
  assert.equal(directEx?.length ?? 0, 0, 'Direct exercises read must be blocked by RLS');

  const { data: pubEx } = await authed
    .from('exercises_public')
    .select('*')
    .eq('lesson_id', '30000000-0000-0000-0000-000000000001');
  assert.ok(pubEx.length >= 2);
  assert.equal('correct_answer' in pubEx[0], false, 'exercises_public must hide correct_answer');

  // Journey 1: A1 student completes a catalog lesson
  const a1LessonRes = await callFn('lesson-generate', token, {
    lessonId: '30000000-0000-0000-0000-000000000001',
  });
  assert.equal(a1LessonRes.status, 200);
  const { error: compErr } = await authed.rpc('record_lesson_completion', {
    p_lesson_id: '30000000-0000-0000-0000-000000000001',
    p_score: 90,
    p_xp_earned: 35,
    p_minutes_practiced: 8,
  });
  assert.ifError(compErr);

  // Journey 2: Student makes repeated grammar mistakes (deterministic grading -> zero LLM cost)
  const exMcId = '40000000-0000-0000-0000-000000000001';
  const m1 = await callFn('answer-evaluate', token, { exerciseId: exMcId, userAnswer: 'going' });
  const m2 = await callFn('answer-evaluate', token, { exerciseId: exMcId, userAnswer: 'is go' });
  assert.equal(m1.status, 200);
  assert.equal(m1.json.gradedBy, 'deterministic');
  assert.equal(m2.json.evaluation.isCorrect, false);
  assert.equal(m2.json.mastery.consecutiveFailures, 2);

  // Journey 3: Recommendations identifies weak area & recommends revision
  const recRes = await callFn('recommendations-sync', token, undefined, 'GET', '?languageCode=en');
  assert.equal(recRes.status, 200);
  assert.ok(
    recRes.json.recommendations.some((r) => r.recommendation_type === 'weak_area_revision'),
    'Expected weak_area_revision recommendation'
  );

  // Journey 4: Student improves weak area
  const fixRes = await callFn('answer-evaluate', token, { exerciseId: exMcId, userAnswer: 'goes' });
  assert.equal(fixRes.status, 200);
  assert.equal(fixRes.json.evaluation.isCorrect, true);
  assert.equal(fixRes.json.mastery.consecutiveFailures, 0);

  // Journey 5 & 6: Vocabulary enters FSRS scheduler, forgets (rating=1), and re-schedules
  const vocabList = await callFn('vocabulary-review', token, undefined, 'GET', '?languageCode=en');
  assert.equal(vocabList.status, 200);
  assert.ok(vocabList.json.cards.length >= 1, 'Expected starter vocabulary cards');
  const vocabId = vocabList.json.cards[0].vocabulary.id;

  const revGood = await callFn('vocabulary-review', token, {
    vocabularyId: vocabId,
    rating: 3,
    mode: 'recall',
  });
  assert.equal(revGood.status, 200);
  assert.equal(revGood.json.activeRecallPassed, true);

  const revForgot = await callFn('vocabulary-review', token, {
    vocabularyId: vocabId,
    rating: 1,
    mode: 'recall',
  });
  assert.equal(revForgot.status, 200);
  assert.equal(revForgot.json.newState, 'forgotten');

  // Journey 7: Writing evaluation
  const writeRes = await callFn('writing-evaluate', token, {
    languageCode: 'en',
    taskType: 'paragraph',
    prompt: 'Describe your daily study habit.',
    submissionText: 'Every day i study English grammar and practice writing short paragraphs to improve.',
  });
  assert.equal(writeRes.status, 200);
  assert.equal(writeRes.json.evaluation.isAutomatedEstimate, true);
  assert.ok(writeRes.json.evaluation.correctedVersion.includes('I study'));

  // Journey 8: Speaking session
  const speakRes = await callFn('speaking-evaluate', token, {
    languageCode: 'en',
    prompt: 'Describe your morning routine.',
    transcriptHint: 'I wake up at seven and review vocabulary before work.',
  });
  assert.equal(speakRes.status, 200);
  assert.equal(speakRes.json.evaluation.phonemeAccuracySupported, false);
  assert.equal(speakRes.json.evaluation.sttProvider, 'mock');

  // Journey 9: AI Teacher 2.0 (mistake breakdown + Socratic hint + context summary) & Progress
  const teacherRes = await callFn('ai-tutor', token, {
    languageCode: 'en',
    mode: 'revision',
    message: 'Yesterday i go yesterday to the office.',
  });
  assert.equal(teacherRes.status, 200);
  assert.ok(teacherRes.json.reply.socraticHint, 'Revision mode should include Socratic hint');
  assert.ok(teacherRes.json.reply.mistakeBreakdown, 'Mistake should return 6-step mistakeBreakdown');

  const { data: masteryRows } = await authed.from('skill_mastery').select('*').eq('user_id', userId);
  assert.ok(masteryRows.length >= 3, 'Expected skill_mastery rows across grammar, vocabulary, writing, speaking');

  // Journey 10: Updated personalized learning path
  const currRes = await callFn('curriculum-generate', token, {
    languageCode: 'en',
    goalSlug: 'ielts_prep',
    currentLevel: 'B1',
    dailyMinutes: 30,
  });
  assert.equal(currRes.status, 200);
  assert.ok(currRes.json.modules.length >= 2);

  await admin.auth.admin.deleteUser(userId);
  console.log('ALL 10 V1.1 LEARNING JOURNEY TESTS PASSED.');
}

run().catch((err) => {
  console.error('V1.1 Journey Test Failed:', err);
  process.exit(1);
});
