import { Listing } from '@/domain/catalog/entities/Listing';

export interface FavoriteRepository {
  isFavorite(listingId: string): Promise<boolean>;
  toggle(listingId: string): Promise<boolean>;
  list(): Promise<Listing[]>;
}
