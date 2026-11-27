import { PurchaseRequestRepository } from '../repositories/PurchaseRequestRepository';

export class CreatePurchaseRequestUseCase {
  constructor(private readonly repository: PurchaseRequestRepository) {}

  execute(listingId: string) {
    if (!listingId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.create(listingId);
  }
}
