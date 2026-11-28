import { FavoriteRepository } from '../repositories/FavoriteRepository';

export class IsFavoriteUseCase {
  constructor(private readonly repository: FavoriteRepository) {}

  execute(listingId: string): Promise<boolean> {
    if (!listingId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.isFavorite(listingId);
  }
}
