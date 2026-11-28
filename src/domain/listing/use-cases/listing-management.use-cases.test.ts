import { describe, expect, it, vi } from 'vitest';
import { Listing } from '../../catalog/entities/Listing';
import { ListingRepository } from '../../catalog/repositories/ListingRepository';
import { GetListingImageUrlUseCase } from './GetListingImageUrl';
import { HideListingUseCase } from './HideListing';
import { MarkListingSoldUseCase } from './MarkListingSold';
import { PublishListingUseCase } from './PublishListing';
import { UpdateListingUseCase } from './UpdateListing';
import { UploadListingImageUseCase } from './UploadListingImage';

const listing: Listing = {
  id: 'listing-1',
  sellerId: 'seller-1',
  categoryId: 'category-1',
  title: 'Used jacket',
  description: 'Good condition',
  price: 100,
  condition: 'good',
  city: 'Hanoi',
  status: 'draft',
  version: 1,
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
  images: ['seller-1/listing-1/image.jpg'],
};

const input = {
  title: 'Used jacket',
  description: 'Good condition',
  price: 100,
  condition: 'good' as const,
  categoryId: 'category-1',
  city: 'Hanoi',
  imagePaths: listing.images,
};

describe('listing management use cases', () => {
  it('rejects publishing a listing without one to five images', async () => {
    const repository = {
      getById: vi.fn().mockResolvedValue({ ...listing, images: [] }),
      publish: vi.fn(),
    } as unknown as ListingRepository;

    await expect(new PublishListingUseCase(repository).execute(listing.id)).rejects.toThrow('VALIDATION_ERROR');
    expect(repository.publish).not.toHaveBeenCalled();
  });

  it('rejects unsupported image types and files larger than 5 MB', async () => {
    const repository = { uploadImage: vi.fn() } as unknown as ListingRepository;
    const useCase = new UploadListingImageUseCase(repository);

    expect(() => useCase.execute(listing.id, { uri: 'file://image.gif', mimeType: 'image/gif' }, 0)).toThrow('VALIDATION_ERROR');
    expect(() => useCase.execute(listing.id, { uri: 'file://image.jpg', mimeType: 'image/jpeg', fileSize: 5 * 1024 * 1024 + 1 }, 0)).toThrow('IMAGE_TOO_LARGE');
    expect(() => useCase.execute(listing.id, { uri: 'file://image.jpg', mimeType: 'image/jpeg' }, 5)).toThrow('VALIDATION_ERROR');
    expect(repository.uploadImage).not.toHaveBeenCalled();
    await useCase.execute(listing.id, { uri: 'file://image.jpg', mimeType: 'image/jpeg' }, 2);
    expect(repository.uploadImage).toHaveBeenCalledWith(listing.id, { uri: 'file://image.jpg', mimeType: 'image/jpeg' }, 2);
  });

  it('validates edit image count and delegates owner actions', async () => {
    const repository = {
      update: vi.fn().mockResolvedValue(listing),
      hide: vi.fn().mockResolvedValue(listing),
      markSold: vi.fn().mockResolvedValue(listing),
      getImageUrl: vi.fn().mockResolvedValue('https://signed.example/image'),
    } as unknown as ListingRepository;
    const update = new UpdateListingUseCase(repository);

    expect(() => update.execute(listing.id, { ...input, imagePaths: [] }, 1)).toThrow('VALIDATION_ERROR');
    await update.execute(listing.id, input, 1);
    await new HideListingUseCase(repository).execute(listing.id);
    await new MarkListingSoldUseCase(repository).execute(listing.id);
    await expect(new GetListingImageUrlUseCase(repository).execute(listing.images[0])).resolves.toContain('signed.example');

    expect(repository.update).toHaveBeenCalledWith(listing.id, input, 1);
    expect(repository.hide).toHaveBeenCalledWith(listing.id);
    expect(repository.markSold).toHaveBeenCalledWith(listing.id);
  });
});
