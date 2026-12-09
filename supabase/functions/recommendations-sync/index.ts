import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { requireAuth } from '../_shared/auth.ts';
import { buildCompactStudentContext, syncRecommendationsServer } from '../_shared/learning-context.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET' && req.method !== 'POST') {
    return errorResponse('METHOD_NOT_ALLOWED', 'Only GET/POST supported.', 405);
  }

  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;

  const url = new URL(req.url);
  const languageCode = url.searchParams.get('languageCode') ?? 'en';

  const { data: lang } = await auth.serviceClient
    .from('languages')
    .select('id, code, name')
    .eq('code', languageCode)
    .maybeSingle();

  if (!lang) return errorResponse('NOT_FOUND', 'Language not found.', 404);

  await syncRecommendationsServer(auth.serviceClient, auth.user.id, lang.id);
  const [{ data: recommendations }, ctx] = await Promise.all([
    auth.serviceClient
      .from('learning_recommendations')
      .select('*')
      .eq('user_id', auth.user.id)
      .eq('language_id', lang.id)
      .eq('status', 'active')
      .order('priority', { ascending: true }),
    buildCompactStudentContext(auth.serviceClient, auth.user.id, lang.id),
  ]);

  return jsonResponse({
    languageCode: lang.code,
    recommendations: recommendations ?? [],
    context: ctx,
  });
});
