import { Listing, ListingQuery } from '../entities/Listing';
import { ListingRepository, Paginated } from '../repositories/ListingRepository';

export class SearchListingsUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(query: ListingQuery): Promise<Paginated<Listing>> {
    return this.repository.list(query);
  }
}
