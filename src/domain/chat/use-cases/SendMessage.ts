import { ChatRepository } from '../repositories/ChatRepository';

export class SendMessageUseCase {
  constructor(private readonly repository: ChatRepository) {}

  execute(conversationId: string, body: string) {
    if (!conversationId.trim()) throw new Error('VALIDATION_ERROR');
    if (!body.trim() || body.length > 2000) throw new Error('VALIDATION_ERROR');
    return this.repository.sendMessage(conversationId, body.trim());
  }
}
