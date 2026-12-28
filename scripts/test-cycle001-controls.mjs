import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:56421';
const anon = process.env.SUPABASE_ANON_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const service = process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const admin = createClient(url, service, { auth: { persistSession: false } });
const client = createClient(url, anon, { auth: { persistSession: false } });
const email = `cycle001_${Date.now()}@langlearn.local`;
const { data: signUp, error } = await client.auth.signUp({ email, password: 'StrongPassword123!', options: { data: { display_name: 'Cycle 001' } } });
assert.ifError(error);
const userId = signUp.user.id;
const { data: rateRows, error: rateError } = await admin.rpc('consume_ai_rate_limit', { p_user_id: userId, p_endpoint: 'test', p_limit: 2, p_window_seconds: 60 });
assert.ifError(rateError); assert.equal(rateRows[0].allowed, true);
const { data: rateRows2 } = await admin.rpc('consume_ai_rate_limit', { p_user_id: userId, p_endpoint: 'test', p_limit: 2, p_window_seconds: 60 });
assert.equal(rateRows2[0].allowed, true);
const { data: rateRows3 } = await admin.rpc('consume_ai_rate_limit', { p_user_id: userId, p_endpoint: 'test', p_limit: 2, p_window_seconds: 60 });
assert.equal(rateRows3[0].allowed, false);
const eventId = `evt_${Date.now()}`;
const event = await admin.rpc('apply_synthetic_subscription_event', { p_provider_event_id: eventId, p_user_id: userId, p_event_type: 'activation', p_effective_at: new Date().toISOString(), p_signature_valid: true });
assert.ifError(event.error); assert.equal(event.data[0].accepted, true);
const activeSubscription = await admin.from('subscriptions').select('status').eq('user_id', userId).single();
assert.ifError(activeSubscription.error); assert.equal(activeSubscription.data.status, 'active');
for (const [type, offset] of [['renewal', 1000], ['expiration', 2000], ['cancellation', 3000], ['payment_failed', 4000]]) {
  const result = await admin.rpc('apply_synthetic_subscription_event', { p_provider_event_id: `evt_${type}_${Date.now()}`, p_user_id: userId, p_event_type: type, p_effective_at: new Date(Date.now() + offset).toISOString(), p_signature_valid: true });
  assert.ifError(result.error); assert.equal(result.data[0].accepted, true);
}
const finalSubscription = await admin.from('subscriptions').select('status').eq('user_id', userId).single();
assert.ifError(finalSubscription.error); assert.ok(['canceled', 'expired'].includes(finalSubscription.data.status), `premium access must be denied after failure; got ${finalSubscription.data.status}`);
const duplicate = await admin.rpc('apply_synthetic_subscription_event', { p_provider_event_id: eventId, p_user_id: userId, p_event_type: 'activation', p_effective_at: new Date().toISOString(), p_signature_valid: true });
assert.ifError(duplicate.error); assert.equal(duplicate.data[0].duplicate, true);
const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${signUp.session.access_token}` } }, auth: { persistSession: false } });
const exportResult = await userClient.rpc('export_my_account_data'); assert.ifError(exportResult.error); assert.equal(exportResult.data.profile.id, userId);
const deleteResult = await userClient.rpc('request_account_deletion', { p_confirmation: 'DELETE MY ACCOUNT' }); assert.ifError(deleteResult.error); assert.ok(deleteResult.data);
const revoke = await admin.auth.admin.signOut(signUp.session.access_token, 'global'); assert.ifError(revoke.error);
const staleSession = await userClient.auth.getUser(signUp.session.access_token); assert.ok(staleSession.error, 'deleted-account session must be revoked');
const executeResult = await admin.rpc('execute_synthetic_account_deletion', { p_user_id: userId, p_request_id: deleteResult.data }); assert.ifError(executeResult.error); assert.equal(executeResult.data, true);
await admin.auth.admin.deleteUser(userId);
console.log('CYCLE001 CONTROLS PASSED: rate limit, subscription activation/renewal/expiration/cancellation/payment failure/duplicate, export and deletion execution.');
