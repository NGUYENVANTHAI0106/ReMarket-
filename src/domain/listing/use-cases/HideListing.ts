import { ListingRepository } from '../../catalog/repositories/ListingRepository';

export class HideListingUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(id: string) {
    if (!id.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.hide(id);
  }
}
