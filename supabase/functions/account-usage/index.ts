import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { requireAuth } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') return errorResponse('METHOD_NOT_ALLOWED', 'Only GET is supported.', 405);

  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;

  const [{ data: subscription }, { data: usage }] = await Promise.all([
    auth.userClient.from('subscriptions').select('plan_tier, status, current_period_end').maybeSingle(),
    auth.userClient
      .from('usage_limits')
      .select('daily_ai_requests_limit, daily_ai_requests_used, monthly_ai_tokens_limit, monthly_ai_tokens_used, window_reset_at')
      .maybeSingle(),
  ]);

  return jsonResponse({
    subscription: subscription ?? { plan_tier: 'free', status: 'active' },
    usage: usage ?? {
      daily_ai_requests_limit: 30,
      daily_ai_requests_used: 0,
      monthly_ai_tokens_limit: 150000,
      monthly_ai_tokens_used: 0,
    },
  });
});
