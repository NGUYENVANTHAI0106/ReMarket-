import { ListingImageUpload } from '../../catalog/entities/Listing';
import { ListingRepository } from '../../catalog/repositories/ListingRepository';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maxImageBytes = 5 * 1024 * 1024;

export class UploadListingImageUseCase {
  constructor(private readonly repository: ListingRepository) {}

  execute(listingId: string, image: ListingImageUpload, position: number) {
    if (!listingId.trim() || !image.uri.trim() || !image.mimeType || !allowedTypes.has(image.mimeType)) {
      throw new Error('VALIDATION_ERROR');
    }
    if (!Number.isInteger(position) || position < 0 || position >= 5) throw new Error('VALIDATION_ERROR');
    if (image.fileSize !== undefined && image.fileSize > maxImageBytes) {
      throw new Error('IMAGE_TOO_LARGE');
    }
    return this.repository.uploadImage(listingId, image, position);
  }
}
