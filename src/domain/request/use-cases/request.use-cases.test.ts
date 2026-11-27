import { describe, expect, it, vi } from 'vitest';
import { CreatePurchaseRequestUseCase } from './CreatePurchaseRequest';
import { DecidePurchaseRequestUseCase } from './DecidePurchaseRequest';
import { PurchaseRequestRepository } from '../repositories/PurchaseRequestRepository';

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
});
