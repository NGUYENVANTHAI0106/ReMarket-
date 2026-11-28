import { ListingRepository } from '../../catalog/repositories/ListingRepository';

export class MarkListingSoldUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(id: string) {
    if (!id.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.markSold(id);
  }
}
