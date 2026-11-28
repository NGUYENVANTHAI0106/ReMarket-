import { PurchaseRequestRepository } from '../repositories/PurchaseRequestRepository';

export class DecidePurchaseRequestUseCase {
  constructor(private readonly repository: PurchaseRequestRepository) {}

  accept(requestId: string) {
    if (!requestId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.accept(requestId);
  }

  reject(requestId: string) {
    if (!requestId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.reject(requestId);
  }

  cancel(requestId: string) {
    if (!requestId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.cancel(requestId);
  }

  complete(requestId: string) {
    if (!requestId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.complete(requestId);
  }
}
