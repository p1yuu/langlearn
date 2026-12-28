import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const anon = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const service = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const admin = createClient(url, service, { auth: { persistSession: false } });
const auth = createClient(url, anon, { auth: { persistSession: false } });
const { data, error } = await auth.auth.signUp({ email: `ollama_cycle002_${Date.now()}@langlearn.local`, password: 'StrongPassword123!' });
assert.ifError(error);
const headers = { 'Content-Type': 'application/json', apikey: anon, Authorization: `Bearer ${data.session.access_token}` };
const ask = async (message) => {
  const started = Date.now();
  const response = await fetch(`${url}/functions/v1/ai-tutor`, { method: 'POST', headers, body: JSON.stringify({ languageCode: 'en', mode: 'grammar_help', message }) });
  const json = await response.json();
  assert.equal(response.status, 200, JSON.stringify(json));
  assert.equal(json.provider, 'ollama');
  assert.equal(json.provider, 'ollama');
  assert.ok(json.reply?.reply);
  assert.ok(json.conversationId);
  return { latencyMs: Date.now() - started, conversationId: json.conversationId, replyLength: json.reply.reply.length };
};
const cold = await ask('Correct this sentence and explain the vocabulary: She go to work every day.');
const warm = await ask('Correct this sentence and explain the vocabulary: She go to work every day.');
const concurrent = await Promise.all([ask('Correct this sentence and explain the vocabulary: She go to work every day.'), ask('Correct this sentence and explain the vocabulary: She go to work every day.')]);
const usage = await fetch(`${url}/functions/v1/account-usage`, { headers });
assert.equal(usage.status, 200);
await admin.auth.admin.deleteUser(data.user.id);
console.log(JSON.stringify({ provider: 'ollama', model: 'qwen3:1.7b', cold, warm, concurrent, usageStatus: usage.status }));
