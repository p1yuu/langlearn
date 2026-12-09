const REDACTED_KEYS = new Set([
  'authorization',
  'apikey',
  'api_key',
  'openai_api_key',
  'anthropic_api_key',
  'gemini_api_key',
  'supabase_service_role_key',
  'password',
  'token',
  'access_token',
  'refresh_token',
]);

function sanitize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(sanitize);

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = sanitize(v);
    }
  }
  return out;
}

export function logInfo(event: string, meta?: Record<string, unknown>) {
  console.log(JSON.stringify({ level: 'info', event, ts: new Date().toISOString(), ...(meta ? { meta: sanitize(meta) } : {}) }));
}

export function logError(event: string, error: unknown, meta?: Record<string, unknown>) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(JSON.stringify({ level: 'error', event, message, ts: new Date().toISOString(), ...(meta ? { meta: sanitize(meta) } : {}) }));
}
