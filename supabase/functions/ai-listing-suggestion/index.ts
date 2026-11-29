import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const encoder = new TextEncoder();
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

function response(body: BodyInit | null, status = 200, headers: HeadersInit = {}): Response {
  return new Response(body, {
    status,
    headers: { ...corsHeaders, ...Object.fromEntries(new Headers(headers).entries()) },
  });
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return response(null, 204);
  if (req.method !== 'POST') return response('Method not allowed', 405);

  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return response('UNAUTHENTICATED', 401);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: auth } } },
  );
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return response('UNAUTHENTICATED', 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return response('VALIDATION_ERROR', 400);
  }
  const keywords = String(body.keywords ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!keywords || keywords.length > 500) return response('VALIDATION_ERROR', 400);

  const providerUrl = Deno.env.get('AI_PROVIDER_BASE_URL');
  const model = Deno.env.get('AI_MODEL')?.trim();
  const apiKey = Deno.env.get('AI_API_KEY');
  if (!providerUrl || !model || !apiKey) return response('AI_NOT_CONFIGURED', 503);

  const endpoint = providerUrl.replace(/\/+$/, '');
  let isGemini: boolean;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:') return response('AI_NOT_CONFIGURED', 503);
    isGemini = url.hostname === 'generativelanguage.googleapis.com';
  } catch {
    return response('AI_NOT_CONFIGURED', 503);
  }
  const signal = AbortSignal.timeout(45_000);
  let upstream: Response;
  try {
    upstream = isGemini
      ? await fetch(`${endpoint}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: 'Viết tiếng Việt marketing trung tính, không bịa thương hiệu, tình trạng hoặc bảo hành.' }],
          },
          contents: [{
            role: 'user',
            parts: [{
              text: `Từ khóa: ${keywords}\nTình trạng: ${body.condition ?? ''}\nGiá: ${body.price ?? ''}\nĐiểm nổi bật: ${body.highlights ?? ''}`,
            }],
          }],
          generationConfig: { maxOutputTokens: 300 },
        }),
      })
      : await fetch(`${endpoint}/chat/completions`, {
        method: 'POST',
        signal,
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: true,
          messages: [
            { role: 'system', content: 'Viết tiếng Việt marketing trung tính, không bịa thương hiệu, tình trạng hoặc bảo hành.' },
            { role: 'user', content: `Từ khóa: ${keywords}\nTình trạng: ${body.condition ?? ''}\nGiá: ${body.price ?? ''}\nĐiểm nổi bật: ${body.highlights ?? ''}` },
          ],
        }),
      });
  } catch {
    return response('AI_PROVIDER_ERROR', 502);
  }
  if (upstream.status === 429) return response('RATE_LIMITED', 429);
  if (!upstream.ok || !upstream.body) return response('AI_PROVIDER_ERROR', 502);

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body?.getReader();
      if (!reader) {
        controller.close();
        return;
      }
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') {
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
            return;
          }
          try {
            const event = JSON.parse(payload);
            const text = isGemini
              ? event.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? '').join('')
              : event.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'delta', text })}\n\n`));
          } catch {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', message: 'SERVER_ERROR' })}\n\n`));
          }
        }
      }
      buffer += decoder.decode();
      const finalLine = buffer.trim();
      if (finalLine.startsWith('data:')) {
        const payload = finalLine.slice(5).trim();
        if (payload && payload !== '[DONE]') {
          try {
            const event = JSON.parse(payload);
            const text = isGemini
              ? event.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? '').join('')
              : event.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'delta', text })}\n\n`));
          } catch {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', message: 'SERVER_ERROR' })}\n\n`));
          }
        }
      }
      controller.close();
    },
  });

  return response(stream, 200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
});
