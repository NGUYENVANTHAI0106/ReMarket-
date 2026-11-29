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
      if (response.status === 400 || response.status === 422) {
        const errorCode = await response.text();
        if (errorCode === 'AI_IMAGE_INVALID' || errorCode === 'AI_IMAGE_UNSUPPORTED') throw new Error(errorCode);
      }
      if (response.status === 401) throw new Error('UNAUTHENTICATED');
      if (response.status === 502) throw new Error('AI_PROVIDER_ERROR');
      if (response.status === 429) throw new Error('RATE_LIMITED');
      if (response.status === 404) throw new Error('AI_FUNCTION_UNAVAILABLE');
      if (response.status === 503) throw new Error('AI_NOT_CONFIGURED');
      throw new Error('SERVER_ERROR');
    }
    if (!response.body) throw new Error('SERVER_ERROR');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          const result = parseSseLine(buffer);
          if (result?.text) yield result.text;
        }
        return;
      }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const result = parseSseLine(line);
        if (result?.text) yield result.text;
        if (result?.done) return;
      }
    }
  }
}

function parseSseLine(line: string): { done?: boolean; text?: string } | null {
  if (!line.startsWith('data:')) return null;
  const payload = line.slice(5).trim();
  if (!payload) return null;
  if (payload === '[DONE]') return { done: true };
  const event = JSON.parse(payload) as { type?: string; text?: string; message?: string };
  if (event.type === 'error') throw new Error(event.message || 'SERVER_ERROR');
  if (event.type === 'delta' && event.text) return { text: event.text };
  return null;
}
