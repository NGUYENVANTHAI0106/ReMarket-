import { Conversation, Message } from '../entities/Chat';

export interface ChatRepository {
  listConversations(): Promise<Conversation[]>;
  startConversation(listingId: string): Promise<Conversation>;
  listMessages(conversationId: string): Promise<Message[]>;
  sendMessage(conversationId: string, body: string): Promise<Message>;
  subscribeMessages(conversationId: string, listener: (message: Message) => void): () => void;
}
