import { ListingRepository } from '../../catalog/repositories/ListingRepository';

export class DeleteUploadedImagesUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(storagePaths: string[]) {
    if (storagePaths.some((path) => !path.trim())) throw new Error('VALIDATION_ERROR');
    return this.repository.deleteUploadedImages(storagePaths);
  }
}
