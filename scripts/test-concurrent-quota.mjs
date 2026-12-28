import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || 'http://127.0.0.1:56421';
const anon = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const service = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const admin = createClient(url, service, { auth: { persistSession: false } });
const client = createClient(url, anon, { auth: { persistSession: false } });
const { data, error } = await client.auth.signUp({ email: `quota_${Date.now()}@langlearn.local`, password: 'StrongPassword123!' });
assert.ifError(error);
const calls = await Promise.all(Array.from({ length: 25 }, () => admin.rpc('consume_ai_rate_limit', { p_user_id: data.user.id, p_endpoint: 'cycle002-concurrent', p_limit: 20, p_window_seconds: 60 })));
const allowed = calls.filter((item) => item.data?.[0]?.allowed === true).length;
const denied = calls.filter((item) => item.data?.[0]?.allowed === false).length;
assert.equal(allowed, 20);
assert.equal(denied, 5);
await admin.auth.admin.deleteUser(data.user.id);
console.log(JSON.stringify({ concurrentRequests: 25, allowed, denied, result: 'passed' }));
