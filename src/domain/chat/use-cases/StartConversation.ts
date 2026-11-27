import { ChatRepository } from '../repositories/ChatRepository';

export class StartConversationUseCase {
  constructor(private readonly repository: ChatRepository) {}

  execute(listingId: string) {
    if (!listingId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.startConversation(listingId);
  }
}
