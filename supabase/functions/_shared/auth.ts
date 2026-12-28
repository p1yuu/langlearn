import { createClient, type SupabaseClient, type User } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { getServerEnv } from './env.ts';
import { errorResponse } from './cors.ts';

export interface AuthContext {
  user: User;
  userClient: SupabaseClient;
  serviceClient: SupabaseClient;
}

export async function requireAuth(req: Request): Promise<AuthContext | Response> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse('UNAUTHORIZED', 'Missing or invalid Authorization header.', 401);
  }

  const env = getServerEnv();
  const userClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });

  const { data, error } = await userClient.auth.getUser();
  if (error || !data?.user) {
    return errorResponse('UNAUTHORIZED', 'Invalid or expired session token.', 401);
  }

  const serviceClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });

  return {
    user: data.user,
    userClient,
    serviceClient,
  };
}

export async function enforceAiQuota(
  serviceClient: SupabaseClient,
  userId: string,
  tokensEstimated = 500,
  endpoint = 'ai'
): Promise<Response | { remainingRequests: number; resetAt: string }> {
  const env = getServerEnv();
  const { data: rateData, error: rateError } = await serviceClient.rpc('consume_ai_rate_limit', {
    p_user_id: userId, p_endpoint: endpoint, p_limit: env.rateLimitPerMinute, p_window_seconds: 60,
  });
  if (rateError) {
    return errorResponse('RATE_LIMIT_CHECK_FAILED', 'Unable to verify request rate limit.', 503);
  }
  const rateRow = Array.isArray(rateData) ? rateData[0] : rateData;
  if (!rateRow?.allowed) {
    return errorResponse('RATE_LIMITED', 'Too many AI requests. Please wait a moment.', 429);
  }

  const { data, error } = await serviceClient.rpc('consume_ai_quota', {
    p_user_id: userId,
    p_tokens_estimated: tokensEstimated,
  });

  if (error) {
    return errorResponse('QUOTA_CHECK_FAILED', 'Unable to verify usage quota.', 500);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || !row.allowed) {
    return errorResponse(
      'QUOTA_EXCEEDED',
      'Daily AI request quota reached. Upgrade or wait until reset.',
      429,
      { resetAt: row?.reset_at }
    );
  }

  return {
    remainingRequests: row.remaining_requests,
    resetAt: row.reset_at,
  };
}
