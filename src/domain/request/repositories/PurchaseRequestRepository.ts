import { PurchaseRequest } from '../entities/PurchaseRequest';
import { SellerRevenue } from '../entities/SellerRevenue';

export interface PurchaseRequestRepository {
  create(listingId: string): Promise<PurchaseRequest>;
  listForBuyer(): Promise<PurchaseRequest[]>;
  listForSeller(): Promise<PurchaseRequest[]>;
  accept(requestId: string): Promise<PurchaseRequest>;
  reject(requestId: string): Promise<PurchaseRequest>;
  cancel(requestId: string): Promise<PurchaseRequest>;
  complete(requestId: string): Promise<PurchaseRequest>;
  getSellerRevenue(): Promise<SellerRevenue>;
}
