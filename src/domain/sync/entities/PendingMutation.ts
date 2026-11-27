export type MutationStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';
export type MutationOperation =
  | 'create_listing'
  | 'update_listing'
  | 'publish_listing'
  | 'toggle_favorite';

export interface PendingMutation {
  id: string;
  operation: MutationOperation;
  entityType: 'listing' | 'favorite';
  entityId: string;
  payload: Record<string, unknown>;
  baseVersion: number;
  attempts: number;
  createdAt: string;
  status: MutationStatus;
  idempotencyKey: string;
  lastError?: string;
}
