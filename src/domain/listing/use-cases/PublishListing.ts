import { ListingRepository } from '../../catalog/repositories/ListingRepository';

export class PublishListingUseCase {
  constructor(private readonly repository: ListingRepository) {}

  async execute(draftId: string) {
    if (!draftId.trim()) throw new Error('VALIDATION_ERROR');
    const listing = await this.repository.getById(draftId);
    if (!listing || listing.images.length < 1 || listing.images.length > 5) {
      throw new Error('VALIDATION_ERROR');
    }
    return this.repository.publish(draftId);
  }
}
