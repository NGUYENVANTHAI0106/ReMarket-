import { supabase } from '@/core/config/supabase';
import { AIDescriptionRepository, AISuggestionInput } from '@/domain/ai/repositories/AIDescriptionRepository';

export class SupabaseStreamingAIRepository implements AIDescriptionRepository {
  async *streamSuggestion(input: AISuggestionInput, signal?: AbortSignal): AsyncIterable<string> {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!session) throw new Error('UNAUTHENTICATED');

    const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    if (!baseUrl) throw new Error('AI chưa được cấu hình');

    const response = await fetch(`${baseUrl}/functions/v1/ai-listing-suggestion`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      signal,
    });

    if (!response.ok) {
      throw new Error(response.status === 429 ? 'RATE_LIMITED' : 'SERVER_ERROR');
    }
    if (!response.body) throw new Error('SERVER_ERROR');

    const reader = response.body.getReader();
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
        if (!payload) continue;
        if (payload === '[DONE]') return;
        const event = JSON.parse(payload) as { type?: string; text?: string; message?: string };
        if (event.type === 'delta' && event.text) yield event.text;
        if (event.type === 'error') throw new Error(event.message || 'SERVER_ERROR');
      }
    }
  }
}
