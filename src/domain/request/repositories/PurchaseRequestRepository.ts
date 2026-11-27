import { PurchaseRequest } from '../entities/PurchaseRequest';

export interface PurchaseRequestRepository {
  create(listingId: string): Promise<PurchaseRequest>;
  listForBuyer(): Promise<PurchaseRequest[]>;
  listForSeller(): Promise<PurchaseRequest[]>;
  accept(requestId: string): Promise<PurchaseRequest>;
  reject(requestId: string): Promise<PurchaseRequest>;
  complete(requestId: string): Promise<PurchaseRequest>;
}
