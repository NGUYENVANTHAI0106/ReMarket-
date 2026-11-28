import { supabase } from '@/core/config/supabase';
import { Listing } from '@/domain/catalog/entities/Listing';
import { AdminRepository, ListingModerationAction } from '@/domain/admin/repositories/AdminRepository';

type ListingRow = {
  id: string;
  seller_id: string;
  category_id: string;
  title: string;
  description: string;
  price: number;
  condition: Listing['condition'];
  city: string;
  status: Listing['status'];
  version: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  listing_images?: { storage_path: string; position?: number }[];
};

export class SupabaseAdminRepository implements AdminRepository {
  async listListings(): Promise<Listing[]> {
    const { data, error } = await supabase
      .from('listings')
      .select('*,listing_images(storage_path,position)')
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data ?? [])
      .map((row) => mapListing(row as ListingRow))
      .sort((left, right) => Number(right.status === 'pending') - Number(left.status === 'pending'));
  }

  async moderateListing(listingId: string, action: ListingModerationAction): Promise<Listing> {
    const { error } = await supabase.rpc('admin_moderate_listing', {
      target_listing_id: listingId,
      moderation_action: action,
    });
    if (error) throw error;
    const { data, error: readError } = await supabase
      .from('listings')
      .select('*,listing_images(storage_path,position)')
      .eq('id', listingId)
      .single();
    if (readError) throw readError;
    return mapListing(data as ListingRow);
  }
}

function mapListing(row: ListingRow): Listing {
  return {
    id: row.id,
    sellerId: row.seller_id,
    categoryId: row.category_id,
    title: row.title,
    description: row.description,
    price: Number(row.price),
    condition: row.condition,
    city: row.city,
    status: row.status,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at ?? undefined,
    images: [...(row.listing_images ?? [])]
      .sort((left, right) => (left.position ?? 0) - (right.position ?? 0))
      .map((image) => image.storage_path),
  };
}
