import { PendingMutation } from '../entities/PendingMutation';

export interface SyncRepository {
  getPending(userId: string): Promise<PendingMutation[]>;
  add(userId: string, mutation: PendingMutation): Promise<void>;
  update(userId: string, mutation: PendingMutation): Promise<void>;
  remove(userId: string, id: string): Promise<void>;
  clearForUser(userId: string): Promise<void>;
  cacheListing(userId: string, listing: unknown): Promise<void>;
  getCachedListings(userId: string): Promise<unknown[]>;
}
