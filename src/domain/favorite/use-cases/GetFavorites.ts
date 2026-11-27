import { Listing } from '@/domain/catalog/entities/Listing';
import { FavoriteRepository } from '../repositories/FavoriteRepository';

export class GetFavoritesUseCase {
  constructor(private readonly repository: FavoriteRepository) {}

  execute(): Promise<Listing[]> {
    return this.repository.list();
  }
}
