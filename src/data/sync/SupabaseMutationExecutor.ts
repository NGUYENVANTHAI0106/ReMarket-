import { supabase } from '@/core/config/supabase';
import { PendingMutation } from '@/domain/sync/entities/PendingMutation';
import { MutationExecutor } from '@/domain/sync/use-cases/SyncPendingChanges';

export class SupabaseMutationExecutor implements MutationExecutor {
  async execute(mutation: PendingMutation): Promise<'synced' | 'conflict'> {
    if (mutation.operation === 'create_listing') {
      const { error } = await supabase.from('listings').insert({
        ...mutation.payload,
        status: 'draft',
      }).select().single();
      if (error) throw error;
      return 'synced';
    }

    if (mutation.operation === 'publish_listing') {
      const { error } = await supabase.from('listings').update({ status: 'published' }).eq('id', mutation.entityId);
      if (error) throw error;
      return 'synced';
    }

    if (mutation.operation === 'update_listing') {
      const { data, error } = await supabase.from('listings')
        .update({ ...mutation.payload, version: mutation.baseVersion + 1 })
        .eq('id', mutation.entityId)
        .eq('version', mutation.baseVersion)
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (!data) return 'conflict';
      return 'synced';
    }

    if (mutation.operation === 'toggle_favorite') {
      const payload = mutation.payload as { listingId: string; userId: string; active: boolean };
      if (payload.active) {
        const { error } = await supabase.from('favorites').upsert({
          user_id: payload.userId,
          listing_id: payload.listingId,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from('favorites')
          .delete()
          .eq('user_id', payload.userId)
          .eq('listing_id', payload.listingId);
        if (error) throw error;
      }
      return 'synced';
    }

    throw new Error('UNKNOWN_MUTATION');
  }
}
