import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SupabaseListingRepository } from './SupabaseListingRepository';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getUser: vi.fn(),
  from: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  single: vi.fn(),
  maybeSingle: vi.fn(),
  storageFrom: vi.fn(),
  upload: vi.fn(),
  cacheListing: vi.fn(),
  add: vi.fn(),
}));

vi.mock('@/core/config/supabase', () => ({
  supabase: {
    auth: { getSession: mocks.getSession, getUser: mocks.getUser },
    from: mocks.from,
    storage: { from: mocks.storageFrom },
  },
}));

vi.mock('@/data/local/LocalSyncRepository', () => ({
  createLocalSyncRepository: () => ({
    cacheListing: mocks.cacheListing,
    add: mocks.add,
  }),
}));

describe('SupabaseListingRepository listing creation and image upload', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const query = {
      insert: mocks.insert,
      update: mocks.update,
      delete: mocks.delete,
      select: mocks.select,
      eq: mocks.eq,
      single: mocks.single,
      maybeSingle: mocks.maybeSingle,
      then: (
        resolve: (value: { data: unknown[]; error: null }) => unknown,
        reject: (reason?: unknown) => unknown,
      ) => Promise.resolve({ data: [], error: null }).then(resolve, reject),
    };
    mocks.select.mockReturnValue(query);
    mocks.eq.mockReturnValue(query);
    mocks.insert.mockReturnValue(query);
    mocks.update.mockReturnValue(query);
    mocks.delete.mockReturnValue(query);
    mocks.from.mockReturnValue(query);
    mocks.storageFrom.mockReturnValue({ upload: mocks.upload });
    mocks.getSession.mockResolvedValue({
      data: { session: { user: { id: 'seller-1' } } },
      error: null,
    });
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'seller-1' } }, error: null });
    mocks.single.mockResolvedValue({
      data: {
        id: 'listing-1',
        seller_id: 'seller-1',
        category_id: 'category-1',
        title: 'Áo khoác',
        description: 'Còn tốt',
        price: 150000,
        condition: 'good',
        city: 'Hà Nội',
        status: 'draft',
        version: 1,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        listing_images: [],
      },
      error: null,
    });
    mocks.maybeSingle.mockResolvedValue({
      data: {
        id: 'listing-1',
        seller_id: 'seller-1',
        category_id: 'category-1',
        title: 'Áo khoác',
        description: 'Còn tốt',
        price: 150000,
        condition: 'good',
        city: 'Hà Nội',
        status: 'draft',
        version: 1,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        listing_images: [],
      },
      error: null,
    });
    mocks.cacheListing.mockResolvedValue(undefined);
    mocks.upload.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('verifies the authenticated user before inserting a listing with that seller id', async () => {
    const repository = new SupabaseListingRepository();

    await repository.createDraft({
      title: 'Áo khoác',
      description: 'Còn tốt',
      price: 150000,
      condition: 'good',
      categoryId: 'category-1',
      city: 'Hà Nội',
      imagePaths: ['blob:temporary-image'],
    });

    expect(mocks.getUser.mock.invocationCallOrder[0]).toBeLessThan(mocks.insert.mock.invocationCallOrder[0]);
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ seller_id: 'seller-1' }));
  });

  it('does not create a listing when the stored session has no verified user', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    const repository = new SupabaseListingRepository();

    await expect(repository.createDraft({
      title: 'Áo khoác',
      description: 'Còn tốt',
      price: 150000,
      condition: 'good',
      categoryId: 'category-1',
      city: 'Hà Nội',
      imagePaths: ['blob:temporary-image'],
    })).rejects.toThrow('UNAUTHENTICATED');
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it('uploads a normalized Blob under the authenticated user folder', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['image-data'], { type: 'application/octet-stream' }),
    }));
    const repository = new SupabaseListingRepository();

    const path = await repository.uploadImage('listing-1', {
      uri: 'blob:temporary-image',
      mimeType: 'IMAGE/PNG',
      fileName: 'photo.png',
    }, 0);

    expect(path).toMatch(/^seller-1\/listing-1\/\d+-0\.png$/);
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.upload).toHaveBeenCalledWith(
      path,
      expect.objectContaining({ type: 'image/png' }),
      { contentType: 'image/png', upsert: false },
    );
  });

  it('rejects image upload without a verified user before storage access', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    const repository = new SupabaseListingRepository();

    await expect(repository.uploadImage('listing-1', {
      uri: 'blob:temporary-image',
      mimeType: 'image/jpeg',
    }, 0)).rejects.toThrow('UNAUTHENTICATED');
    expect(mocks.storageFrom).not.toHaveBeenCalled();
  });

  it('creates a database listing before uploading and attaching data-URI images', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['image-data'], { type: 'image/png' }),
    }));
    const repository = new SupabaseListingRepository();
    const imageUpload = {
      uri: 'data:image/png;base64,aGVsbG8=',
      mimeType: 'image/png',
      fileName: 'photo.png',
      base64: 'aGVsbG8=',
    };

    const draft = await repository.createDraft({
      title: 'Áo khoác',
      description: 'Còn tốt',
      price: 150000,
      condition: 'good',
      categoryId: 'category-1',
      city: 'Hà Nội',
      imagePaths: [imageUpload.uri],
      imageUploads: [imageUpload],
    });
    expect(mocks.from).not.toHaveBeenCalledWith('listing_images');

    const storagePath = await repository.uploadImage(draft.id, imageUpload, 0);
    await repository.update(draft.id, {
      title: 'Áo khoác',
      description: 'Còn tốt',
      price: 150000,
      condition: 'good',
      categoryId: 'category-1',
      city: 'Hà Nội',
      imagePaths: [storagePath],
    }, draft.version);

    expect(storagePath).toMatch(/^seller-1\/listing-1\/\d+-0\.png$/);
    expect(mocks.insert).toHaveBeenNthCalledWith(2, [{
      listing_id: draft.id,
      storage_path: storagePath,
      position: 0,
    }]);
    expect(mocks.insert.mock.invocationCallOrder[0]).toBeLessThan(mocks.upload.mock.invocationCallOrder[0]);
    expect(mocks.upload.mock.invocationCallOrder[0]).toBeLessThan(mocks.insert.mock.invocationCallOrder[1]);
    expect(mocks.from).toHaveBeenCalledWith('listing_images');
  });

  it('includes the attempted storage path with the original Storage error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['image-data'], { type: 'image/jpeg' }),
    }));
    mocks.upload.mockResolvedValue({ error: { code: '403', message: 'new row violates row-level security policy' } });
    const repository = new SupabaseListingRepository();

    await expect(repository.uploadImage('listing-1', {
      uri: 'data:image/jpeg;base64,aGVsbG8=',
      mimeType: 'image/jpeg',
    }, 2)).rejects.toThrow(/403: new row violates row-level security policy \(storagePath: seller-1\/listing-1\/\d+-2\.jpg\)/);
  });
});
