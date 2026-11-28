import { describe, expect, it, vi } from 'vitest';
import { FavoriteRepository } from '../repositories/FavoriteRepository';
import { GetFavoritesUseCase } from './GetFavorites';
import { IsFavoriteUseCase } from './IsFavorite';
import { ToggleFavoriteUseCase } from './ToggleFavorite';

describe('favorite use cases', () => {
  it('rejects an empty listing id without calling the repository', async () => {
    const repository = { toggle: vi.fn() } as unknown as FavoriteRepository;
    expect(() => new ToggleFavoriteUseCase(repository).execute(' ')).toThrow('VALIDATION_ERROR');
    expect(repository.toggle).not.toHaveBeenCalled();
  });

  it('returns the updated favorite state from the repository', async () => {
    const repository = { toggle: vi.fn().mockResolvedValue(true) } as unknown as FavoriteRepository;
    await expect(new ToggleFavoriteUseCase(repository).execute('listing-1')).resolves.toBe(true);
    expect(repository.toggle).toHaveBeenCalledWith('listing-1');
  });

  it('loads the current favorite state for a listing', async () => {
    const repository = { isFavorite: vi.fn().mockResolvedValue(true) } as unknown as FavoriteRepository;
    await expect(new IsFavoriteUseCase(repository).execute('listing-1')).resolves.toBe(true);
    expect(repository.isFavorite).toHaveBeenCalledWith('listing-1');
  });

  it('returns the current favorite listings', async () => {
    const listings = [{ id: 'listing-1', title: 'Used laptop' }];
    const repository = { list: vi.fn().mockResolvedValue(listings) } as unknown as FavoriteRepository;
    await expect(new GetFavoritesUseCase(repository).execute()).resolves.toEqual(listings);
  });
});
