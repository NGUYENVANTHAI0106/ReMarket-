import { PendingMutation } from '../entities/PendingMutation';
import { SyncRepository } from '../repositories/SyncRepository';

export interface MutationExecutor {
  execute(mutation: PendingMutation): Promise<'synced' | 'conflict'>;
}

export class SyncPendingChangesUseCase {
  private running = false;

  constructor(
    private readonly repository: SyncRepository,
    private readonly executor: MutationExecutor,
  ) {}

  async execute(userId: string): Promise<{ synced: number; conflicts: number; failed: number }> {
    if (this.running) return { synced: 0, conflicts: 0, failed: 0 };
    this.running = true;
    let synced = 0;
    let conflicts = 0;
    let failed = 0;
    try {
      const mutations = await this.repository.getPending(userId);
      for (const original of mutations) {
        const mutation: PendingMutation = { ...original, status: 'syncing', attempts: original.attempts + 1 };
        await this.repository.update(userId, mutation);
        try {
          const result = await this.executor.execute(mutation);
          if (result === 'conflict') {
            await this.repository.update(userId, { ...mutation, status: 'conflict' });
            conflicts++;
          } else {
            await this.repository.remove(userId, mutation.id);
            synced++;
          }
        } catch (error) {
          const attempts = mutation.attempts;
          await this.repository.update(userId, {
            ...mutation,
            status: attempts >= 8 ? 'failed' : 'pending',
            lastError: error instanceof Error ? error.message : 'NETWORK_ERROR',
          });
          failed++;
        }
      }
      return { synced, conflicts, failed };
    } finally {
      this.running = false;
    }
  }
}
