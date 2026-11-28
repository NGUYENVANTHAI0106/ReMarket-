import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SupabaseAdminRepository } from './SupabaseAdminRepository';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  order: vi.fn(),
}));

vi.mock('@/core/config/supabase', () => ({
  supabase: { from: mocks.from },
}));

describe('SupabaseAdminRepository listing moderation queue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('orders pending listings first and sorts their images by position', async () => {
    const data = [
      {
        id: 'published-1', seller_id: 'seller-1', category_id: 'category-1',
        title: 'Published', description: '', price: 100, condition: 'good', city: 'Hà Nội',
        status: 'published', version: 1, created_at: '', updated_at: '',
        listing_images: [],
      },
      {
        id: 'pending-1', seller_id: 'seller-2', category_id: 'category-1',
        title: 'Pending', description: '', price: 200, condition: 'new', city: 'Huế',
        status: 'pending', version: 1, created_at: '', updated_at: '',
        listing_images: [
          { storage_path: 'seller-2/pending-1/second.jpg', position: 1 },
          { storage_path: 'seller-2/pending-1/cover.jpg', position: 0 },
        ],
      },
    ];
    const query = {
      select: mocks.select,
      order: mocks.order,
      then: (
        resolve: (value: { data: typeof data; error: null }) => unknown,
        reject: (reason?: unknown) => unknown,
      ) => Promise.resolve({ data, error: null }).then(resolve, reject),
    };
    mocks.select.mockReturnValue(query);
    mocks.order.mockReturnValue(query);
    mocks.from.mockReturnValue(query);

    const listings = await new SupabaseAdminRepository().listListings();

    expect(listings.map((listing) => listing.id)).toEqual(['pending-1', 'published-1']);
    expect(listings[0].images).toEqual(['seller-2/pending-1/cover.jpg', 'seller-2/pending-1/second.jpg']);
  });
});
