export type PurchaseRequestStatus = 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';

export interface PurchaseRequest {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  status: PurchaseRequestStatus;
  createdAt: string;
  updatedAt: string;
}
