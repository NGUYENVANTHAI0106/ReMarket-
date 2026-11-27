import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const encoder = new TextEncoder();

serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return new Response('UNAUTHENTICATED', { status: 401 });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: auth } } },
  );
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return new Response('UNAUTHENTICATED', { status: 401 });

  const body = await req.json();
  const keywords = String(body.keywords ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!keywords || keywords.length > 500) return new Response('VALIDATION_ERROR', { status: 400 });

  const providerUrl = Deno.env.get('AI_PROVIDER_BASE_URL');
  const model = Deno.env.get('AI_MODEL');
  const apiKey = Deno.env.get('AI_API_KEY');
  if (!providerUrl || !model || !apiKey) return new Response('AI_NOT_CONFIGURED', { status: 503 });

  const isGemini = providerUrl.includes('generativelanguage.googleapis.com');
  const upstream = isGemini
    ? await fetch(`${providerUrl}/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
    : await fetch(`${providerUrl}/chat/completions`, {
        method: 'POST',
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
  if (!upstream.ok) return new Response('AI_PROVIDER_ERROR', { status: 502 });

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
      controller.close();
    },
  });

  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
});
