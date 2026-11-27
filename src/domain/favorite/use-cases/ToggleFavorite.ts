import { FavoriteRepository } from '../repositories/FavoriteRepository';

export class ToggleFavoriteUseCase {
  constructor(private readonly repository: FavoriteRepository) {}

  execute(listingId: string): Promise<boolean> {
    if (!listingId.trim()) throw new Error('VALIDATION_ERROR');
    return this.repository.toggle(listingId);
  }
}
