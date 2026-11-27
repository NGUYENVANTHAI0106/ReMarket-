import { ListingRepository } from '../repositories/ListingRepository';

export class GetListingByIdUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(id: string) {
    if (!id.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.getById(id);
  }
}
