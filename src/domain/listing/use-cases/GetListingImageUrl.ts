import { ListingRepository } from '../../catalog/repositories/ListingRepository';

export class GetListingImageUrlUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(storagePath: string) {
    if (!storagePath.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.getImageUrl(storagePath);
  }
}
