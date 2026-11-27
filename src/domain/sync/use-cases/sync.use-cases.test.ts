import { describe, expect, it, vi } from 'vitest';
import { SyncPendingChangesUseCase } from './SyncPendingChanges';
import { PendingMutation } from '../entities/PendingMutation';
import { SyncRepository } from '../repositories/SyncRepository';

const mutation: PendingMutation = {
  id: 'm1',
  operation: 'publish_listing',
  entityType: 'listing',
  entityId: 'l1',
  payload: {},
  baseVersion: 1,
  attempts: 0,
  createdAt: '2026-11-27T00:00:00Z',
  status: 'pending',
  idempotencyKey: 'm1',
};

describe('SyncPendingChangesUseCase', () => {
  it('removes mutation after successful sync', async () => {
    const repository = {
      getPending: vi.fn().mockResolvedValue([mutation]),
      update: vi.fn(),
      remove: vi.fn(),
    } as unknown as SyncRepository;
    const executor = { execute: vi.fn().mockResolvedValue('synced') };
    const result = await new SyncPendingChangesUseCase(repository, executor).execute('u1');
    expect(result.synced).toBe(1);
    expect(repository.remove).toHaveBeenCalledWith('u1', 'm1');
  });

  it('marks server version conflict', async () => {
    const repository = {
      getPending: vi.fn().mockResolvedValue([mutation]),
      update: vi.fn(),
      remove: vi.fn(),
    } as unknown as SyncRepository;
    const executor = { execute: vi.fn().mockResolvedValue('conflict') };
    const result = await new SyncPendingChangesUseCase(repository, executor).execute('u1');
    expect(result.conflicts).toBe(1);
  });
});
