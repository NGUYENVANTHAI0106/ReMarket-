import { afterEach, describe, expect, it, vi } from 'vitest';
import { SupabaseStreamingAIRepository } from './SupabaseStreamingAIRepository';

vi.mock('@/core/config/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'test-access-token' } },
        error: null,
      }),
    },
  },
}));

describe('SupabaseStreamingAIRepository', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('parses SSE deltas split across chunks and flushes the last unterminated event', async () => {
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://project.example');
    const chunks = [
      'data: {"type":"del',
      'ta","text":"Hello"}\n\n' + 'data: {"type":"delta","text":" world"}',
    ];
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode(chunks[0]));
        controller.enqueue(encoder.encode(chunks[1]));
        controller.close();
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response(body, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const deltas: string[] = [];
    for await (const delta of new SupabaseStreamingAIRepository().streamSuggestion({
      keywords: '',
      condition: 'good',
      price: 100,
      imageBase64: '/9j/AA==',
    })) {
      deltas.push(delta);
    }

    expect(deltas).toEqual(['Hello', ' world']);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://project.example/functions/v1/ai-listing-suggestion',
      expect.objectContaining({ method: 'POST', body: expect.stringContaining('"imageBase64":"/9j/AA=="') }),
    );
  });

  it('surfaces an error event instead of silently ending the stream', async () => {
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://project.example');
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"type":"error","message":"RATE_LIMITED"}\n\n'));
        controller.close();
      },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status: 200 })));

    const deltas: string[] = [];
    const consume = async () => {
      for await (const delta of new SupabaseStreamingAIRepository().streamSuggestion({
        keywords: 'used jacket',
        condition: 'good',
        price: 100,
        highlights: '',
      })) {
        deltas.push(delta);
      }
    };

    await expect(consume()).rejects.toThrow('RATE_LIMITED');
    expect(deltas).toHaveLength(0);
  });
});
