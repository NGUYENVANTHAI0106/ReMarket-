import { ListingDraftInput, ListingRepository } from '../../catalog/repositories/ListingRepository';

export class CreateListingUseCase {
  constructor(private readonly repository: ListingRepository) {}

  async execute(input: ListingDraftInput) {
    if (!input.title.trim() || input.title.length > 120) throw new Error('VALIDATION_ERROR');
    if (!input.description.trim()) throw new Error('VALIDATION_ERROR');
    if (!Number.isFinite(input.price) || input.price < 0) throw new Error('VALIDATION_ERROR');
    if (!input.categoryId || !input.city.trim()) throw new Error('VALIDATION_ERROR');
    const imageCount = input.imagePaths?.length ?? 0;
    if (imageCount < 1 || imageCount > 5) throw new Error('VALIDATION_ERROR');
    return this.repository.createDraft(input);
  }
}
