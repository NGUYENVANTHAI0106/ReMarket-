export interface AISuggestionInput {
  keywords: string;
  condition: string;
  price: number;
  highlights?: string;
  imageBase64?: string;
}

export interface AIDescriptionRepository {
  streamSuggestion(input: AISuggestionInput, signal?: AbortSignal): AsyncIterable<string>;
}
