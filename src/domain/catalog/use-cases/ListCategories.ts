import { ListingRepository } from '../repositories/ListingRepository';

export class ListCategoriesUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute() {
    return this.repository.listCategories();
  }
}
