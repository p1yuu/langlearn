export type AiProviderName = 'mock' | 'openai' | 'anthropic' | 'gemini' | 'ollama';

export interface ServerEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  aiProvider: AiProviderName;
  aiModel: string;
  aiTimeoutMs: number;
  aiMaxRetries: number;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  geminiApiKey?: string;
  ollamaBaseUrl?: string;
  rateLimitPerMinute: number;
}

export function getServerEnv(): ServerEnv {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    throw new Error('Missing required Supabase environment variables on server.');
  }

  const rawProvider = (Deno.env.get('AI_PROVIDER') ?? 'mock').toLowerCase();
  const aiProvider: AiProviderName =
    rawProvider === 'openai' || rawProvider === 'anthropic' || rawProvider === 'gemini' || rawProvider === 'ollama'
      ? rawProvider
      : 'mock';

  const aiTimeoutMs = Math.min(60000, Math.max(3000, Number(Deno.env.get('AI_TIMEOUT_MS') ?? '25000')));
  const aiMaxRetries = Math.min(3, Math.max(0, Number(Deno.env.get('AI_MAX_RETRIES') ?? '2')));
  const rateLimitPerMinute = Math.min(120, Math.max(5, Number(Deno.env.get('AI_RATE_LIMIT_PER_MINUTE') ?? '20')));

  return {
    supabaseUrl,
    supabaseAnonKey,
    supabaseServiceRoleKey,
    aiProvider,
    aiModel: Deno.env.get('AI_MODEL') ?? (aiProvider === 'mock' ? 'mock-v1' : aiProvider === 'ollama' ? 'qwen3:1.7b' : 'gpt-4o-mini'),
    aiTimeoutMs,
    aiMaxRetries,
    openaiApiKey: Deno.env.get('OPENAI_API_KEY') || undefined,
    anthropicApiKey: Deno.env.get('ANTHROPIC_API_KEY') || undefined,
    geminiApiKey: Deno.env.get('GEMINI_API_KEY') || undefined,
    ollamaBaseUrl: Deno.env.get('OLLAMA_BASE_URL') || 'http://host.docker.internal:11434',
    rateLimitPerMinute,
  };
}
