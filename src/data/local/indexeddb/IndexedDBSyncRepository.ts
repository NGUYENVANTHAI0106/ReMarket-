import Dexie, { Table } from 'dexie';
import { PendingMutation } from '@/domain/sync/entities/PendingMutation';
import { SyncRepository } from '@/domain/sync/repositories/SyncRepository';

interface UserMutationRow extends PendingMutation {
  userId: string;
}

interface CachedListingRow {
  id: string;
  userId: string;
  listing: unknown;
  cachedAt: string;
}

class ReMarketDB extends Dexie {
  mutations!: Table<UserMutationRow, string>;
  listings!: Table<CachedListingRow, string>;

  constructor() {
    super('remarket-local');
    this.version(1).stores({
      mutations: 'id,userId,status,createdAt',
      listings: 'id,userId,cachedAt',
    });
  }
}

export class IndexedDBSyncRepository implements SyncRepository {
  private readonly db = new ReMarketDB();

  async getPending(userId: string): Promise<PendingMutation[]> {
    return this.db.mutations
      .where('userId')
      .equals(userId)
      .filter((row) => row.status !== 'synced')
      .sortBy('createdAt');
  }

  async add(userId: string, mutation: PendingMutation): Promise<void> {
    await this.db.mutations.put({ ...mutation, userId });
  }

  async update(userId: string, mutation: PendingMutation): Promise<void> {
    await this.db.mutations.put({ ...mutation, userId });
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.db.mutations.where('id').equals(id).and((row) => row.userId === userId).delete();
  }

  async clearForUser(userId: string): Promise<void> {
    await this.db.mutations.where('userId').equals(userId).delete();
    await this.db.listings.where('userId').equals(userId).delete();
  }

  async cacheListing(userId: string, listing: unknown): Promise<void> {
    const row = listing as { id: string };
    await this.db.listings.put({ id: row.id, userId, listing, cachedAt: new Date().toISOString() });
  }

  async getCachedListings(userId: string): Promise<unknown[]> {
    const rows = await this.db.listings.where('userId').equals(userId).sortBy('cachedAt');
    return rows.map((row) => row.listing);
  }
}
