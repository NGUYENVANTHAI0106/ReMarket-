import { describe, expect, it, vi } from 'vitest';
import { CreatePurchaseRequestUseCase } from './CreatePurchaseRequest';
import { DecidePurchaseRequestUseCase } from './DecidePurchaseRequest';
import { PurchaseRequestRepository } from '../repositories/PurchaseRequestRepository';
import { GetSellerRevenueUseCase } from './GetSellerRevenue';

describe('purchase request use cases', () => {
  it('rejects missing listing', () => {
    const repository = {} as PurchaseRequestRepository;
    expect(() => new CreatePurchaseRequestUseCase(repository).execute('')).toThrow('VALIDATION_ERROR');
  });

  it('accepts request by id', async () => {
    const request = { id: 'r1', listingId: 'l1', buyerId: 'b1', sellerId: 's1', status: 'accepted', createdAt: '', updatedAt: '' };
    const repository = { accept: vi.fn().mockResolvedValue(request) } as unknown as PurchaseRequestRepository;
    await expect(new DecidePurchaseRequestUseCase(repository).accept('r1')).resolves.toEqual(request);
  });

  it('cancels a request through the repository', async () => {
    const request = { id: 'r1', listingId: 'l1', buyerId: 'b1', sellerId: 's1', status: 'cancelled', createdAt: '', updatedAt: '' };
    const repository = { cancel: vi.fn().mockResolvedValue(request) } as unknown as PurchaseRequestRepository;
    await expect(new DecidePurchaseRequestUseCase(repository).cancel('r1')).resolves.toEqual(request);
    expect(repository.cancel).toHaveBeenCalledWith('r1');
  });

  it('returns seller sales revenue from the repository', async () => {
    const summary = { totalRevenue: 250000, soldCount: 2 };
    const repository = { getSellerRevenue: vi.fn().mockResolvedValue(summary) } as unknown as PurchaseRequestRepository;

    await expect(new GetSellerRevenueUseCase(repository).execute()).resolves.toEqual(summary);
    expect(repository.getSellerRevenue).toHaveBeenCalledOnce();
  });
});
