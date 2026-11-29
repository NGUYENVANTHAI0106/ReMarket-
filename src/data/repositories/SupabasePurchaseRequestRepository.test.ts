import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SupabasePurchaseRequestRepository } from './SupabasePurchaseRequestRepository';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock('@/core/config/supabase', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    rpc: mocks.rpc,
  },
}));

describe('SupabasePurchaseRequestRepository seller revenue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'seller-1' } }, error: null });
    mocks.rpc.mockResolvedValue({
      data: [{ total_revenue: '250000', sold_count: 2 }],
      error: null,
    });
  });

  it('maps the seller-only revenue RPC into a typed summary', async () => {
    await expect(new SupabasePurchaseRequestRepository().getSellerRevenue()).resolves.toEqual({
      totalRevenue: 250000,
      soldCount: 2,
    });
    expect(mocks.rpc).toHaveBeenCalledWith('get_seller_revenue');
  });

  it('reports missing hosted revenue migration instead of returning zero', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202' } });
    await expect(new SupabasePurchaseRequestRepository().getSellerRevenue()).rejects.toThrow('Máy chủ chưa cập nhật chức năng doanh thu.');
  });

  it('requires an authenticated seller before requesting revenue', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(new SupabasePurchaseRequestRepository().getSellerRevenue()).rejects.toThrow('UNAUTHENTICATED');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
