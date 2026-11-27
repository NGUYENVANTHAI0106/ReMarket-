import { describe, expect, it, vi } from 'vitest';
import { SendMessageUseCase } from './SendMessage';
import { StartConversationUseCase } from './StartConversation';
import { ChatRepository } from '../repositories/ChatRepository';

describe('chat use cases', () => {
  it('rejects empty message', () => {
    const repository = {} as ChatRepository;
    expect(() => new SendMessageUseCase(repository).execute('c1', '  ')).toThrow('VALIDATION_ERROR');
  });

  it('starts conversation with listing id', async () => {
    const conversation = { id: 'c1', listingId: 'l1', buyerId: 'b1', sellerId: 's1', createdAt: '' };
    const repository = { startConversation: vi.fn().mockResolvedValue(conversation) } as unknown as ChatRepository;
    await expect(new StartConversationUseCase(repository).execute('l1')).resolves.toEqual(conversation);
  });
});
