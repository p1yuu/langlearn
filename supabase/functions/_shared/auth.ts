import { createClient, type SupabaseClient, type User } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { getServerEnv } from './env.ts';
import { errorResponse } from './cors.ts';

export interface AuthContext {
  user: User;
  userClient: SupabaseClient;
  serviceClient: SupabaseClient;
}

// In-memory per-isolate sliding window rate limiter (complemented by DB daily quota)
const minuteBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkMinuteRateLimit(userId: string, maxPerMinute: number): boolean {
  const now = Date.now();
  const entry = minuteBuckets.get(userId);
  if (!entry || now >= entry.resetAt) {
    minuteBuckets.set(userId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMinute) {
    return false;
  }
  entry.count += 1;
  return true;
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
  tokensEstimated = 500
): Promise<Response | { remainingRequests: number; resetAt: string }> {
  const env = getServerEnv();
  if (!checkMinuteRateLimit(userId, env.rateLimitPerMinute)) {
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
