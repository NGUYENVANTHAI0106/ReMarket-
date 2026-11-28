import { describe, expect, it, vi } from 'vitest';
import { CreateListingUseCase } from '../../listing/use-cases/CreateListing';
import { ListingRepository } from '../repositories/ListingRepository';

describe('CreateListingUseCase', () => {
  it('rejects negative price', async () => {
    const repository = { createDraft: vi.fn() } as unknown as ListingRepository;
    await expect(new CreateListingUseCase(repository).execute({
      title: 'Áo khoác',
      description: 'Còn tốt',
      price: -1,
      condition: 'good',
      categoryId: 'c1',
      city: 'Hà Nội',
    })).rejects.toThrow('VALIDATION_ERROR');
  });

  it('rejects more than five images', async () => {
    const repository = { createDraft: vi.fn() } as unknown as ListingRepository;
    await expect(new CreateListingUseCase(repository).execute({
      title: 'Áo khoác',
      description: 'Còn tốt',
      price: 150000,
      condition: 'good',
      categoryId: 'c1',
      city: 'Hà Nội',
      imagePaths: ['1', '2', '3', '4', '5', '6'],
    })).rejects.toThrow('VALIDATION_ERROR');
  });

  it('rejects creating a listing without an image', async () => {
    const repository = { createDraft: vi.fn() } as unknown as ListingRepository;
    await expect(new CreateListingUseCase(repository).execute({
      title: 'Áo khoác',
      description: 'Còn tốt',
      price: 150000,
      condition: 'good',
      categoryId: 'c1',
      city: 'Hà Nội',
      imagePaths: [],
    })).rejects.toThrow('VALIDATION_ERROR');
    expect(repository.createDraft).not.toHaveBeenCalled();
  });
});
