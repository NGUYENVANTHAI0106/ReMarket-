import { supabase } from '@/core/config/supabase';
import { Listing, ListingQuery } from '@/domain/catalog/entities/Listing';
import { ListingDraftInput, ListingRepository, Paginated } from '@/domain/catalog/repositories/ListingRepository';
import { createLocalSyncRepository } from '@/data/local/LocalSyncRepository';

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
  listing_images?: { storage_path: string }[];
};

export class SupabaseListingRepository implements ListingRepository {
  private readonly local = createLocalSyncRepository();

  async list(query: ListingQuery): Promise<Paginated<Listing>> {
    const from = (query.page - 1) * query.pageSize;
    let request = supabase
      .from('listings')
      .select('*,listing_images(storage_path)', { count: 'exact' })
      .eq('status', 'published')
      .is('deleted_at', null);

    if (query.keyword?.trim()) request = request.ilike('title', `%${query.keyword.trim()}%`);
    if (query.categoryId) request = request.eq('category_id', query.categoryId);
    if (query.condition) request = request.eq('condition', query.condition);
    if (query.minPrice !== undefined) request = request.gte('price', query.minPrice);
    if (query.maxPrice !== undefined) request = request.lte('price', query.maxPrice);
    if (query.sort === 'price_asc') request = request.order('price', { ascending: true });
    else if (query.sort === 'price_desc') request = request.order('price', { ascending: false });
    else request = request.order('created_at', { ascending: false });

    try {
      const { data, count, error } = await request.range(from, from + query.pageSize);
      if (error) throw error;
      const items = (data ?? []).map((row) => this.map(row as ListingRow));
      const user = await supabase.auth.getUser();
      if (user.data.user) {
        await Promise.all(items.map((item) => this.local.cacheListing(user.data.user!.id, item)));
      }
      return { items, hasMore: (count ?? 0) > from + (data?.length ?? 0) };
    } catch (error) {
      const user = await supabase.auth.getUser();
      if (!user.data.user) throw error;
      const cached = await this.local.getCachedListings(user.data.user.id);
      const items = cached as Listing[];
      const filtered = items.filter((item) => {
        if (query.keyword?.trim() && !item.title.toLowerCase().includes(query.keyword.trim().toLowerCase())) return false;
        if (query.categoryId && item.categoryId !== query.categoryId) return false;
        if (query.condition && item.condition !== query.condition) return false;
        if (query.minPrice !== undefined && item.price < query.minPrice) return false;
        if (query.maxPrice !== undefined && item.price > query.maxPrice) return false;
        return item.status === 'published';
      });
      return { items: filtered.slice(from, from + query.pageSize), hasMore: filtered.length > from + query.pageSize };
    }
  }

  async getById(id: string): Promise<Listing | null> {
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*,listing_images(storage_path)')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      const listing = data ? this.map(data as ListingRow) : null;
      const user = await supabase.auth.getUser();
      if (listing && user.data.user) await this.local.cacheListing(user.data.user.id, listing);
      return listing;
    } catch (error) {
      const user = await supabase.auth.getUser();
      if (!user.data.user) throw error;
      const cached = await this.local.getCachedListings(user.data.user.id) as Listing[];
      return cached.find((item) => item.id === id) ?? null;
    }
  }

  async createDraft(input: ListingDraftInput): Promise<Listing> {
    const user = await supabase.auth.getUser();
    if (!user.data.user) throw new Error('UNAUTHENTICATED');
    try {
      const { data, error } = await supabase.from('listings').insert({
        seller_id: user.data.user.id,
        category_id: input.categoryId,
        title: input.title,
        description: input.description,
        price: input.price,
        condition: input.condition,
        city: input.city,
        status: 'draft',
      }).select('*,listing_images(storage_path)').single();
      if (error) throw error;
      await this.saveImages(data.id, input.imagePaths);
      const listing = this.map(data as ListingRow);
      await this.local.cacheListing(user.data.user.id, listing);
      return listing;
    } catch {
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const now = new Date().toISOString();
      const listing: Listing = {
        id,
        sellerId: user.data.user.id,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        price: input.price,
        condition: input.condition,
        city: input.city,
        status: 'draft',
        version: 1,
        createdAt: now,
        updatedAt: now,
        images: input.imagePaths ?? [],
      };
      await this.local.cacheListing(user.data.user.id, listing);
      await this.local.add(user.data.user.id, {
        id: `mutation-${id}`,
        operation: 'create_listing',
        entityType: 'listing',
        entityId: id,
        payload: {
          seller_id: user.data.user.id,
          category_id: input.categoryId,
          title: input.title,
          description: input.description,
          price: input.price,
          condition: input.condition,
          city: input.city,
        },
        baseVersion: 1,
        attempts: 0,
        createdAt: now,
        status: 'pending',
        idempotencyKey: `mutation-${id}`,
      });
      return listing;
    }
  }

  async publish(draftId: string): Promise<Listing> {
    const { data, error } = await supabase.from('listings').update({ status: 'published', updated_at: new Date().toISOString() }).eq('id', draftId).select('*,listing_images(storage_path)').single();
    if (error) throw error;
    return this.map(data as ListingRow);
  }

  async update(id: string, input: ListingDraftInput, baseVersion: number): Promise<Listing> {
    const { data, error } = await supabase.from('listings').update({
      title: input.title,
      description: input.description,
      price: input.price,
      condition: input.condition,
      category_id: input.categoryId,
      city: input.city,
      version: baseVersion + 1,
      updated_at: new Date().toISOString(),
    }).eq('id', id).eq('version', baseVersion).select('*,listing_images(storage_path)').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('CONFLICT');
    await this.saveImages(id, input.imagePaths);
    return this.map(data as ListingRow);
  }

  async hide(id: string): Promise<Listing> {
    const { data, error } = await supabase.from('listings').update({ status: 'hidden' }).eq('id', id).select('*,listing_images(storage_path)').single();
    if (error) throw error;
    return this.map(data as ListingRow);
  }

  async markSold(id: string): Promise<Listing> {
    const { data, error } = await supabase.from('listings').update({ status: 'sold' }).eq('id', id).select('*,listing_images(storage_path)').single();
    if (error) throw error;
    return this.map(data as ListingRow);
  }

  private async saveImages(listingId: string, imagePaths: string[] = []) {
    await supabase.from('listing_images').delete().eq('listing_id', listingId);
    if (!imagePaths.length) return;
    const rows = imagePaths.map((storage_path, position) => ({ listing_id: listingId, storage_path, position }));
    const { error } = await supabase.from('listing_images').insert(rows);
    if (error) throw error;
  }

  private map(row: ListingRow): Listing {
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
      images: row.listing_images?.map((image) => image.storage_path) ?? [],
    };
  }
}
