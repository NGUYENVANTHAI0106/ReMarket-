import { supabase } from '@/core/config/supabase';
import { Category, Listing, ListingImageUpload, ListingQuery } from '@/domain/catalog/entities/Listing';
import { ListingDraftInput, ListingRepository, Paginated } from '@/domain/catalog/repositories/ListingRepository';
import { createLocalSyncRepository } from '@/data/local/LocalSyncRepository';
import { isExternalListingImageUrl } from '@/data/mappers/listingImageUrl';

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
  listing_images?: { storage_path: string; position?: number }[];
};

const listingImageBucket = 'remarket-listing-images';
const maxImageBytes = 5 * 1024 * 1024;
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export class SupabaseListingRepository implements ListingRepository {
  private readonly local = createLocalSyncRepository();

  async list(query: ListingQuery): Promise<Paginated<Listing>> {
    const from = (query.page - 1) * query.pageSize;
    let request = supabase
      .from('listings')
      .select('*,listing_images(storage_path,position)', { count: 'exact' })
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
        .select('*,listing_images(storage_path,position)')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      let listing = data ? this.map(data as ListingRow) : null;
      if (listing && data) {
        const { data: seller, error: sellerError } = await supabase
          .from('profiles')
          .select('display_name')
          .eq('id', data.seller_id)
          .maybeSingle();
        if (sellerError) throw sellerError;
        listing = { ...listing, sellerDisplayName: seller?.display_name || undefined };
      }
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

  async listMine(): Promise<Listing[]> {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('UNAUTHENTICATED');
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*,listing_images(storage_path,position)')
        .eq('seller_id', user.id)
        .is('deleted_at', null)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      const listings = (data ?? []).map((row) => this.map(row as ListingRow));
      await Promise.all(listings.map((item) => this.local.cacheListing(user.id, item)));
      return listings;
    } catch (error) {
      if (!isNetworkFailure(error)) throw error;
      return await this.local.getCachedListings(user.id) as Listing[];
    }
  }

  async listCategories(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('id,name')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return data ?? [];
  }

  async uploadImage(listingId: string, image: ListingImageUpload, position: number): Promise<string> {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('UNAUTHENTICATED');
    if (!Number.isInteger(position) || position < 0 || position >= 5) throw new Error('VALIDATION_ERROR');
    const contentType = image.mimeType?.toLowerCase();
    if (!contentType || !allowedImageTypes.has(contentType)) throw new Error('UNSUPPORTED_IMAGE_TYPE');
    const extension = imageExtension(contentType, image.fileName);
    const storagePath = `${listingImageFolderPrefix(user.id, listingId)}${Date.now()}-${position}.${extension}`;
    try {
      const response = await fetch(image.uri);
      if (!response.ok) throw new Error('IMAGE_READ_FAILED');
      const sourceBlob = await response.blob();
      const blob = sourceBlob.type.toLowerCase() === contentType
        ? sourceBlob
        : sourceBlob.slice(0, sourceBlob.size, contentType);
      if (blob.size > maxImageBytes || (image.fileSize !== undefined && image.fileSize > maxImageBytes)) {
        throw new Error('IMAGE_TOO_LARGE');
      }

      // Storage RLS validates the owner folder; listing_images RLS validates listing ownership when linking the object.
      const { error } = await supabase.storage
        .from(listingImageBucket)
        .upload(storagePath, blob, { contentType, upsert: false });
      if (error) throw error;
      return storagePath;
    } catch (error) {
      throw new Error(`${formatSupabaseError(error)} (storagePath: ${storagePath})`);
    }
  }

  async getImageUrl(storagePath: string): Promise<string> {
    if (isExternalListingImageUrl(storagePath)) return storagePath;
    const { data, error } = await supabase.storage
      .from(listingImageBucket)
      .createSignedUrl(storagePath, 60 * 60);
    if (error) throw error;
    return data.signedUrl;
  }

  async deleteUploadedImages(storagePaths: string[]): Promise<void> {
    if (!storagePaths.length) return;
    const { error } = await supabase.storage.from(listingImageBucket).remove(storagePaths);
    if (error) throw error;
  }

  async createDraft(input: ListingDraftInput): Promise<Listing> {
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    if (authError) throw authError;
    const sessionUser = session?.user ?? null;
    if (!sessionUser) throw new Error('UNAUTHENTICATED');
    const listingId = createUuid();
    try {
      const { data: { user }, error: verificationError } = await supabase.auth.getUser();
      if (verificationError) throw verificationError;
      if (!user) throw new Error('UNAUTHENTICATED');
      const { data, error } = await supabase.from('listings').insert({
        id: listingId,
        seller_id: user.id,
        category_id: input.categoryId,
        title: input.title,
        description: input.description,
        price: input.price,
        condition: input.condition,
        city: input.city,
        status: 'draft',
      }).select('*,listing_images(storage_path,position)').single();
      if (error) throw error;
      const listing = this.map(data as ListingRow);
      await this.local.cacheListing(user.id, listing);
      return listing;
    } catch (error) {
      if (!isNetworkFailure(error)) throw error;
      const now = new Date().toISOString();
      const listing: Listing = {
        id: listingId,
        sellerId: sessionUser.id,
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
        isLocal: true,
      };
      await this.local.cacheListing(sessionUser.id, listing);
      await this.local.add(sessionUser.id, {
        id: `mutation-${listingId}`,
        operation: 'create_listing',
        entityType: 'listing',
        entityId: listingId,
        payload: {
          seller_id: sessionUser.id,
          category_id: input.categoryId,
          title: input.title,
          description: input.description,
          price: input.price,
          condition: input.condition,
          city: input.city,
          imagePaths: input.imagePaths ?? [],
          imageUploads: input.imageUploads ?? [],
        },
        baseVersion: 1,
        attempts: 0,
        createdAt: now,
        status: 'pending',
        idempotencyKey: `mutation-${listingId}`,
      });
      return listing;
    }
  }

  async publish(draftId: string): Promise<Listing> {
    const { count, error: imageError } = await supabase
      .from('listing_images')
      .select('storage_path', { count: 'exact', head: true })
      .eq('listing_id', draftId);
    if (imageError) throw imageError;
    if (!count || count > 5) throw new Error('VALIDATION_ERROR');
    const { data, error } = await supabase.from('listings').update({ status: 'pending', updated_at: new Date().toISOString() }).eq('id', draftId).select('*,listing_images(storage_path,position)').single();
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
    }).eq('id', id).eq('version', baseVersion).select('*,listing_images(storage_path,position)').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('CONFLICT');
    await this.saveImages(id, input.imagePaths);
    const { data: updated, error: readError } = await supabase
      .from('listings')
      .select('*,listing_images(storage_path,position)')
      .eq('id', id)
      .single();
    if (readError) throw new Error(`${formatSupabaseError(readError)} (storagePath: ${input.imagePaths?.join(', ') ?? ''})`);
    return this.map(updated as ListingRow);
  }

  async hide(id: string): Promise<Listing> {
    const { data, error } = await supabase.from('listings').update({ status: 'hidden' }).eq('id', id).select('*,listing_images(storage_path,position)').single();
    if (error) throw error;
    return this.map(data as ListingRow);
  }

  async markSold(id: string): Promise<Listing> {
    const { data, error } = await supabase.from('listings').update({ status: 'sold' }).eq('id', id).select('*,listing_images(storage_path,position)').single();
    if (error) throw error;
    return this.map(data as ListingRow);
  }

  private async saveImages(listingId: string, imagePaths: string[] = []) {
    if (imagePaths.length > 5) throw new Error('VALIDATION_ERROR');
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('UNAUTHENTICATED');
    const expectedPrefix = listingImageFolderPrefix(user.id, listingId);
    const invalidPath = imagePaths.find((path) => !path.startsWith(expectedPrefix) && !isExternalListingImageUrl(path));
    if (invalidPath) {
      throw new Error(`FORBIDDEN_IMAGE_PATH: ${invalidPath} (expected prefix: ${expectedPrefix})`);
    }
    const { data: current, error: readError } = await supabase
      .from('listing_images')
      .select('storage_path,position')
      .eq('listing_id', listingId);
    if (readError) throw new Error(`${formatSupabaseError(readError)} (storagePath: ${imagePaths.join(', ')})`);
    const previousRows = current ?? [];
    const previousPaths = previousRows.map((row) => row.storage_path);
    const { error: deleteError } = await supabase.from('listing_images').delete().eq('listing_id', listingId);
    if (deleteError) throw new Error(`${formatSupabaseError(deleteError)} (storagePath: ${imagePaths.join(', ')})`);
    const rows = imagePaths.map((storage_path, position) => ({ listing_id: listingId, storage_path, position }));
    if (rows.length) {
      const { error } = await supabase.from('listing_images').insert(rows);
      if (error) {
        if (previousRows.length) {
          const { error: restoreError } = await supabase.from('listing_images').insert(
            previousRows.map((row) => ({ listing_id: listingId, storage_path: row.storage_path, position: row.position })),
          );
          if (restoreError) {
            throw new Error(
              `IMAGE_RESTORE_FAILED: ${restoreError.message}; attach error: ${formatSupabaseError(error)} (storagePath: ${imagePaths.join(', ')})`,
            );
          }
        }
        throw new Error(`${formatSupabaseError(error)} (storagePath: ${imagePaths.join(', ')})`);
      }
    }
    const removedPaths = previousPaths.filter(
      (path) => !imagePaths.includes(path) && !isExternalListingImageUrl(path),
    );
    if (removedPaths.length) {
      const { error } = await supabase.storage.from(listingImageBucket).remove(removedPaths);
      if (error) throw new Error(`IMAGE_CLEANUP_FAILED: ${error.message} (storagePath: ${removedPaths.join(', ')})`);
    }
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
      images: [...(row.listing_images ?? [])]
        .sort((left, right) => (left.position ?? 0) - (right.position ?? 0))
        .map((image) => image.storage_path),
    };
  }
}

function isNetworkFailure(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return error instanceof TypeError
    || message.includes('failed to fetch')
    || message.includes('network request failed')
    || message.includes('networkerror');
}

function imageExtension(mimeType: string, fileName?: string): string {
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  const extension = fileName?.split('.').pop()?.toLowerCase();
  return extension && /^[a-z0-9]{1,5}$/.test(extension) ? extension : 'img';
}

function formatSupabaseError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = typeof error.message === 'string' ? error.message : String(error.message);
    const code = 'code' in error && typeof error.code === 'string' ? `${error.code}: ` : '';
    return `${code}${message}`;
  }
  if (error instanceof Error) return error.message;
  return String(error);
}

function listingImageFolderPrefix(userId: string, listingId: string): string {
  return `${userId}/${listingId}/`;
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}
