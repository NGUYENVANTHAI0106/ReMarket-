import { supabase } from '@/core/config/supabase';
import { Listing } from '@/domain/catalog/entities/Listing';
import { FavoriteRepository } from '@/domain/favorite/repositories/FavoriteRepository';

export class SupabaseFavoriteRepository implements FavoriteRepository {
  async isFavorite(listingId: string): Promise<boolean> {
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    const { data, error } = await supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', userData.user.id)
      .eq('listing_id', listingId)
      .maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }

  async toggle(listingId: string): Promise<boolean> {
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    const { data: current, error: readError } = await supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', userData.user.id)
      .eq('listing_id', listingId)
      .maybeSingle();
    if (readError) throw readError;
    const active = Boolean(current);
    if (active) {
      const { error } = await supabase.from('favorites').delete()
        .eq('user_id', userData.user.id).eq('listing_id', listingId);
      if (error) throw error;
      return false;
    }
    const { error } = await supabase.from('favorites').insert({
      user_id: userData.user.id,
      listing_id: listingId,
    });
    if (error) throw error;
    return true;
  }

  async list(): Promise<Listing[]> {
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    const { data, error } = await supabase
      .from('favorites')
      .select('listing:listings(*,listing_images(storage_path))')
      .eq('user_id', userData.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).flatMap((row) => {
      const listing = row.listing as unknown as {
        id: string; seller_id: string; category_id: string; title: string;
        description: string; price: number; condition: Listing['condition'];
        city: string; status: Listing['status']; version: number;
        created_at: string; updated_at: string; listing_images?: { storage_path: string }[];
      } | null;
      if (!listing) return [];
      return [{
        id: listing.id,
        sellerId: listing.seller_id,
        categoryId: listing.category_id,
        title: listing.title,
        description: listing.description,
        price: Number(listing.price),
        condition: listing.condition,
        city: listing.city,
        status: listing.status,
        version: listing.version,
        createdAt: listing.created_at,
        updatedAt: listing.updated_at,
        images: listing.listing_images?.map((image) => image.storage_path) ?? [],
      }];
    });
  }
}
