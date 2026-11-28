import { describe, expect, it, vi } from 'vitest';
import { AdminRepository } from '../repositories/AdminRepository';
import { ModerateListingUseCase } from './ModerateListing';

describe('moderate listing use case', () => {
  it('rejects invalid moderation input', async () => {
    const repository = { moderateListing: vi.fn() } as unknown as AdminRepository;
    expect(() => new ModerateListingUseCase(repository).execute('', 'hide')).toThrow('VALIDATION_ERROR');
    expect(repository.moderateListing).not.toHaveBeenCalled();
  });

  it('delegates an authorized moderation request to the repository', async () => {
    const listing = { id: 'listing-1', status: 'hidden' };
    const repository = { moderateListing: vi.fn().mockResolvedValue(listing) } as unknown as AdminRepository;
    await expect(new ModerateListingUseCase(repository).execute('listing-1', 'hide')).resolves.toEqual(listing);
    expect(repository.moderateListing).toHaveBeenCalledWith('listing-1', 'hide');
  });

  it('supports explicit approval and rejection of pending listings', async () => {
    const repository = { moderateListing: vi.fn().mockResolvedValue({ id: 'listing-1' }) } as unknown as AdminRepository;
    const useCase = new ModerateListingUseCase(repository);

    await useCase.execute('listing-1', 'approve');
    await useCase.execute('listing-1', 'reject');

    expect(repository.moderateListing).toHaveBeenNthCalledWith(1, 'listing-1', 'approve');
    expect(repository.moderateListing).toHaveBeenNthCalledWith(2, 'listing-1', 'reject');
  });
});
