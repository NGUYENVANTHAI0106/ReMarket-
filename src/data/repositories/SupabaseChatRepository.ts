import { supabase } from '@/core/config/supabase';
import { Conversation, Message } from '@/domain/chat/entities/Chat';
import { ChatRepository } from '@/domain/chat/repositories/ChatRepository';

export class SupabaseChatRepository implements ChatRepository {
  async listConversations(): Promise<Conversation[]> {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`buyer_id.eq.${userData.user.id},seller_id.eq.${userData.user.id}`)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => this.mapConversation(row));
  }

  async startConversation(listingId: string): Promise<Conversation> {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('seller_id')
      .eq('id', listingId)
      .single();
    if (listingError) throw listingError;
    if (listing.seller_id === userData.user.id) throw new Error('FORBIDDEN');

    const { data, error } = await supabase
      .from('conversations')
      .upsert({
        listing_id: listingId,
        buyer_id: userData.user.id,
        seller_id: listing.seller_id,
      }, { onConflict: 'listing_id,buyer_id' })
      .select('*')
      .single();
    if (error) throw error;
    return this.mapConversation(data);
  }

  async listMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row) => this.mapMessage(row));
  }

  async sendMessage(conversationId: string, body: string): Promise<Message> {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: userData.user.id, body })
      .select('*')
      .single();
    if (error) throw error;
    return this.mapMessage(data);
  }

  subscribeMessages(conversationId: string, listener: (message: Message) => void): () => void {
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => listener(this.mapMessage(payload.new as unknown as {
        id: string; conversation_id: string; sender_id: string; body: string; created_at: string;
      })))
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }

  private mapConversation(row: { id: string; listing_id: string; buyer_id: string; seller_id: string; created_at: string }): Conversation {
    return { id: row.id, listingId: row.listing_id, buyerId: row.buyer_id, sellerId: row.seller_id, createdAt: row.created_at };
  }

  private mapMessage(row: { id: string; conversation_id: string; sender_id: string; body: string; created_at: string }): Message {
    return { id: row.id, conversationId: row.conversation_id, senderId: row.sender_id, body: row.body, createdAt: row.created_at };
  }
}
