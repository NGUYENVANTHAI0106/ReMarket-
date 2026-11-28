import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SupabaseMutationExecutor } from './SupabaseMutationExecutor';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  listingUpsert: vi.fn(),
  listingStatusUpdate: vi.fn(),
  listingImagesUpsert: vi.fn(),
  storageUpload: vi.fn(),
}));

vi.mock('@/core/config/supabase', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: mocks.from,
    storage: { from: vi.fn(() => ({ upload: mocks.storageUpload })) },
  },
}));

describe('SupabaseMutationExecutor offline image reconciliation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null });
    mocks.listingUpsert.mockResolvedValue({ error: null });
    const listingUpdateQuery = {
      eq: vi.fn(),
      then: (
        resolve: (value: { error: null }) => unknown,
        reject: (reason?: unknown) => unknown,
      ) => Promise.resolve({ error: null }).then(resolve, reject),
    };
    listingUpdateQuery.eq.mockReturnValue(listingUpdateQuery);
    mocks.listingStatusUpdate.mockReturnValue(listingUpdateQuery);
    mocks.listingImagesUpsert.mockResolvedValue({ error: null });
    mocks.storageUpload.mockResolvedValue({ error: null });
    mocks.from.mockImplementation((table: string) => {
      if (table === 'listings') {
        return {
          upsert: mocks.listingUpsert,
          update: mocks.listingStatusUpdate,
          select: () => ({ eq: () => ({ single: async () => ({ data: { seller_id: 'user-1' }, error: null }) }) }),
        };
      }
      return { upsert: mocks.listingImagesUpsert };
    });
  });

  it('uses the queued idempotency key for stable listing and image writes', async () => {
    const executor = new SupabaseMutationExecutor();
    const result = await executor.execute({
      id: 'mutation-key-1',
      operation: 'create_listing',
      entityType: 'listing',
      entityId: '00000000-0000-4000-8000-000000000001',
      payload: {
        seller_id: 'user-1',
        category_id: 'category-1',
        title: 'Used laptop',
        description: 'Works well',
        price: 100,
        condition: 'good',
        city: 'Hà Nội',
        imagePaths: ['blob:temporary-image'],
        imageUploads: [{
          uri: 'blob:temporary-image',
          mimeType: 'image/jpeg',
          fileSize: 5,
          base64: 'aGVsbG8=',
        }],
      },
      baseVersion: 1,
      attempts: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
      status: 'pending',
      idempotencyKey: 'mutation-key-1',
    });

    expect(result).toBe('synced');
    expect(mocks.listingUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ id: '00000000-0000-4000-8000-000000000001', last_mutation_id: 'mutation-key-1' }),
      { onConflict: 'id', ignoreDuplicates: true },
    );
    expect(mocks.storageUpload).toHaveBeenCalledWith(
      'user-1/00000000-0000-4000-8000-000000000001/mutation-key-1-0.jpg',
      expect.any(Blob),
      { contentType: 'image/jpeg', upsert: true },
    );
    expect(mocks.listingImagesUpsert).toHaveBeenCalledWith({
      listing_id: '00000000-0000-4000-8000-000000000001',
      storage_path: 'user-1/00000000-0000-4000-8000-000000000001/mutation-key-1-0.jpg',
      position: 0,
    }, { onConflict: 'listing_id,position' });
    expect(mocks.listingStatusUpdate).toHaveBeenCalledWith({ status: 'pending' });
  });
});
