import { Listing } from '@/domain/catalog/entities/Listing';
import { AdminRepository, ListingModerationAction } from '../repositories/AdminRepository';

export class ModerateListingUseCase {
  constructor(private readonly repository: AdminRepository) {}

  execute(listingId: string, action: ListingModerationAction): Promise<Listing> {
    if (!listingId.trim() || !['approve', 'reject', 'hide', 'publish', 'delete'].includes(action)) {
      throw new Error('VALIDATION_ERROR');
    }
    return this.repository.moderateListing(listingId, action);
  }
}
