import { performance } from 'node:perf_hooks';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const anon = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhbGciOiJIUzI1NiIsInR5cCI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const n = 30;
const client = createClient(url, anon, { auth: { persistSession: false } });
const { data, error } = await client.auth.signUp({ email: `perf_${Date.now()}@langlearn.local`, password: 'StrongPassword123!' });
if (error || !data.session) throw error ?? new Error('No disposable session');
const token = data.session.access_token;
const headers = { apikey: anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const samples = async (name, operation) => {
  const values = []; let errors = 0;
  for (let i = 0; i < n; i += 1) {
    const start = performance.now();
    try { await operation(); } catch { errors += 1; }
    values.push(performance.now() - start);
  }
  values.sort((a, b) => a - b);
  return { name, samples: n, p50Ms: Number(values[Math.floor(n * 0.5)].toFixed(3)), p95Ms: Number(values[Math.floor(n * 0.95)].toFixed(3)), errors };
};
const fn = (name, body) => fetch(`${url}/functions/v1/${name}`, { method: 'POST', headers, body: JSON.stringify(body) }).then(async (r) => { if (!r.ok) throw new Error(`${name}:${r.status}`); return r.json(); });
const results = [
  await samples('lesson-retrieval', () => fetch(`${url}/rest/v1/lessons?select=id,title&limit=10`, { headers }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })),
  await samples('exercise-submission-deterministic', () => fn('answer-evaluate', { exerciseId: '70000000-0000-0000-0000-000000000102', userAnswer: 'Where are you from?' })),
  await samples('ai-tutor-mock', () => fn('ai-tutor', { languageCode: 'en', mode: 'explain', message: 'Explain one beginner vocabulary item.' })),
  await samples('usage-account', () => fetch(`${url}/functions/v1/account-usage`, { headers }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })),
];
await client.auth.admin?.deleteUser?.(data.user.id).catch?.(() => {});
console.log(JSON.stringify({ generatedAt: new Date().toISOString(), environment: 'local Supabase, synthetic learner, current function configuration', results }, null, 2));
