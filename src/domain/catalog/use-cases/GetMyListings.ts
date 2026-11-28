import { ListingRepository } from '../repositories/ListingRepository';

export class GetMyListingsUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute() {
    return this.repository.listMine();
  }
}
