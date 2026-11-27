import { PendingMutation } from '../entities/PendingMutation';
import { SyncRepository } from '../repositories/SyncRepository';

export class QueueMutationUseCase {
  constructor(private readonly repository: SyncRepository) {}

  execute(userId: string, mutation: PendingMutation): Promise<void> {
    if (!userId) throw new Error('UNAUTHENTICATED');
    return this.repository.add(userId, mutation);
  }
}
