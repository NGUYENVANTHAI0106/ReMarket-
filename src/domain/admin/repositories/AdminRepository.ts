import { Listing } from '@/domain/catalog/entities/Listing';

export type ListingModerationAction = 'approve' | 'reject' | 'hide' | 'publish' | 'delete';

export interface AdminRepository {
  listListings(): Promise<Listing[]>;
  moderateListing(listingId: string, action: ListingModerationAction): Promise<Listing>;
}
