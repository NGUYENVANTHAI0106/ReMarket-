import { PurchaseRequestRepository } from '../repositories/PurchaseRequestRepository';
import { SellerRevenue } from '../entities/SellerRevenue';

export class GetSellerRevenueUseCase {
  constructor(private readonly repository: PurchaseRequestRepository) {}

  execute(): Promise<SellerRevenue> {
    return this.repository.getSellerRevenue();
  }
}
