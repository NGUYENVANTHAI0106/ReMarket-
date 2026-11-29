import { AIDescriptionRepository, AISuggestionInput } from '../repositories/AIDescriptionRepository';

export class StreamListingSuggestionUseCase {
  constructor(private readonly repository: AIDescriptionRepository) {}

  execute(input: AISuggestionInput, signal?: AbortSignal): AsyncIterable<string> {
    if ((!input.keywords.trim() && !input.imageBase64) || input.keywords.length > 500) throw new Error('VALIDATION_ERROR');
    if (!Number.isFinite(input.price) || input.price < 0) throw new Error('VALIDATION_ERROR');
    return this.repository.streamSuggestion(input, signal);
  }
}
