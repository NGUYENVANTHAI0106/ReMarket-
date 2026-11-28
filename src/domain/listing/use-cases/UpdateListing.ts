import { ListingDraftInput, ListingRepository } from '../../catalog/repositories/ListingRepository';

export class UpdateListingUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(id: string, input: ListingDraftInput, baseVersion: number) {
    if (!id.trim() || !input.title.trim() || input.title.length > 120 || !input.description.trim()) {
      throw new Error('VALIDATION_ERROR');
    }
    if (!Number.isFinite(input.price) || input.price < 0 || !input.categoryId || !input.city.trim()) {
      throw new Error('VALIDATION_ERROR');
    }
    if ((input.imagePaths?.length ?? 0) < 1 || (input.imagePaths?.length ?? 0) > 5) {
      throw new Error('VALIDATION_ERROR');
    }
    if (!Number.isInteger(baseVersion) || baseVersion < 1) throw new Error('VALIDATION_ERROR');
    return this.repository.update(id, input, baseVersion);
  }
}
