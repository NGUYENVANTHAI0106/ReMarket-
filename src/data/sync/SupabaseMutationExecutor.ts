import { supabase } from '@/core/config/supabase';
import { ListingImageUpload } from '@/domain/catalog/entities/Listing';
import { PendingMutation } from '@/domain/sync/entities/PendingMutation';
import { MutationExecutor } from '@/domain/sync/use-cases/SyncPendingChanges';

const listingImageBucket = 'remarket-listing-images';
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export class SupabaseMutationExecutor implements MutationExecutor {
  async execute(mutation: PendingMutation): Promise<'synced' | 'conflict'> {
    if (mutation.operation === 'create_listing') {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user || mutation.payload.seller_id !== user.id) throw new Error('UNAUTHENTICATED');
      const { error } = await supabase.from('listings').upsert({
        id: mutation.entityId,
        seller_id: user.id,
        category_id: mutation.payload.category_id as string,
        title: mutation.payload.title as string,
        description: mutation.payload.description as string,
        price: mutation.payload.price as number,
        condition: mutation.payload.condition as string,
        city: mutation.payload.city as string,
        status: 'draft',
        last_mutation_id: mutation.idempotencyKey,
      }, { onConflict: 'id', ignoreDuplicates: true });
      if (error) throw error;

      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('seller_id')
        .eq('id', mutation.entityId)
        .single();
      if (listingError) throw listingError;
      if (listing.seller_id !== user.id) throw new Error('FORBIDDEN');

      const paths = Array.isArray(mutation.payload.imagePaths)
        ? mutation.payload.imagePaths.filter((path): path is string => typeof path === 'string')
        : [];
      const uploads = Array.isArray(mutation.payload.imageUploads)
        ? mutation.payload.imageUploads as ListingImageUpload[]
        : [];
      await this.syncListingImages(user.id, mutation, paths, uploads);
      const { error: submissionError } = await supabase.from('listings')
        .update({ status: 'pending' })
        .eq('id', mutation.entityId)
        .eq('seller_id', user.id);
      if (submissionError) throw submissionError;
      return 'synced';
    }

    if (mutation.operation === 'publish_listing') {
      const { error } = await supabase.from('listings')
        .update({ status: 'pending', last_mutation_id: mutation.idempotencyKey })
        .eq('id', mutation.entityId);
      if (error) throw error;
      return 'synced';
    }

    if (mutation.operation === 'update_listing') {
      const { data, error } = await supabase.from('listings')
        .update({
          ...mutation.payload,
          version: mutation.baseVersion + 1,
          last_mutation_id: mutation.idempotencyKey,
        })
        .eq('id', mutation.entityId)
        .eq('version', mutation.baseVersion)
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        const { data: current, error: readError } = await supabase
          .from('listings')
          .select('last_mutation_id')
          .eq('id', mutation.entityId)
          .maybeSingle();
        if (readError) throw readError;
        return current?.last_mutation_id === mutation.idempotencyKey ? 'synced' : 'conflict';
      }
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

  private async syncListingImages(
    userId: string,
    mutation: PendingMutation,
    imagePaths: string[],
    uploads: ListingImageUpload[],
  ): Promise<void> {
    const localPaths = imagePaths.filter((path) => /^(file|blob):/i.test(path));
    if (!localPaths.length && !uploads.length) return;
    if (imagePaths.length > 5 || uploads.length > 5) throw new Error('VALIDATION_ERROR');
    const key = mutation.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
    if (!key) throw new Error('INVALID_IDEMPOTENCY_KEY');

    for (let position = 0; position < Math.max(localPaths.length, uploads.length); position += 1) {
      const image = uploads[position];
      if (!image) throw new Error('OFFLINE_IMAGE_METADATA_MISSING');
      if (!image.mimeType || !allowedImageTypes.has(image.mimeType)) throw new Error('UNSUPPORTED_IMAGE_TYPE');

      let blob: Blob;
      if (image.base64) {
        blob = base64ImageToBlob(image.base64, image.mimeType);
      } else {
        const response = await fetch(image.uri || localPaths[position]);
        if (!response.ok) throw new Error('OFFLINE_IMAGE_READ_FAILED');
        blob = await response.blob();
      }
      if (blob.size > 5 * 1024 * 1024 || (image.fileSize !== undefined && image.fileSize > 5 * 1024 * 1024)) {
        throw new Error('IMAGE_TOO_LARGE');
      }

      const extension = image.mimeType === 'image/jpeg' ? 'jpg' : image.mimeType.slice('image/'.length);
      const storagePath = `${userId}/${mutation.entityId}/${key}-${position}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from(listingImageBucket)
        .upload(storagePath, blob, { contentType: image.mimeType, upsert: true });
      if (uploadError) throw uploadError;

      const { error: imageRowError } = await supabase.from('listing_images').upsert({
        listing_id: mutation.entityId,
        storage_path: storagePath,
        position,
      }, { onConflict: 'listing_id,position' });
      if (imageRowError) throw imageRowError;
    }
  }
}

function base64ImageToBlob(encoded: string, mimeType: string): Blob {
  const clean = encoded.includes(',') ? encoded.slice(encoded.indexOf(',') + 1) : encoded;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const bytes: number[] = [];
  let accumulator = 0;
  let bitCount = 0;
  for (const character of clean) {
    if (character === '=') break;
    const value = alphabet.indexOf(character);
    if (value < 0) continue;
    accumulator = (accumulator << 6) | value;
    bitCount += 6;
    if (bitCount >= 8) {
      bitCount -= 8;
      bytes.push((accumulator >> bitCount) & 0xff);
    }
  }
  return new Blob([new Uint8Array(bytes)], { type: mimeType });
}
