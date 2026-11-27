import * as SQLite from 'expo-sqlite';
import { PendingMutation } from '@/domain/sync/entities/PendingMutation';
import { SyncRepository } from '@/domain/sync/repositories/SyncRepository';

export class SQLiteSyncRepository implements SyncRepository {
  private readonly db = SQLite.openDatabaseSync('remarket.db');

  constructor() {
    this.db.execSync(`
      create table if not exists pending_mutations (
        id text primary key,
        user_id text not null,
        mutation_json text not null,
        created_at text not null,
        status text not null
      );
      create index if not exists pending_mutations_user_idx
        on pending_mutations(user_id, created_at);
      create table if not exists cached_listings (
        id text,
        user_id text not null,
        listing_json text not null,
        cached_at text not null,
        primary key(id, user_id)
      );
      create table if not exists sync_metadata (
        key text primary key,
        value text not null
      );
    `);
  }

  async getPending(userId: string): Promise<PendingMutation[]> {
    const rows = this.db.getAllSync<{ mutation_json: string }>(
      'select mutation_json from pending_mutations where user_id = ? and status != ? order by created_at',
      [userId, 'synced'],
    );
    return rows.map((row) => JSON.parse(row.mutation_json) as PendingMutation);
  }

  async add(userId: string, mutation: PendingMutation): Promise<void> {
    this.db.runSync(
      'insert or replace into pending_mutations(id,user_id,mutation_json,created_at,status) values(?,?,?,?,?)',
      [mutation.id, userId, JSON.stringify(mutation), mutation.createdAt, mutation.status],
    );
  }

  async update(userId: string, mutation: PendingMutation): Promise<void> {
    await this.add(userId, mutation);
  }

  async remove(userId: string, id: string): Promise<void> {
    this.db.runSync('delete from pending_mutations where id = ? and user_id = ?', [id, userId]);
  }

  async clearForUser(userId: string): Promise<void> {
    this.db.runSync('delete from pending_mutations where user_id = ?', [userId]);
    this.db.runSync('delete from cached_listings where user_id = ?', [userId]);
  }

  async cacheListing(userId: string, listing: unknown): Promise<void> {
    const id = (listing as { id: string }).id;
    this.db.runSync(
      'insert or replace into cached_listings(id,user_id,listing_json,cached_at) values(?,?,?,?)',
      [id, userId, JSON.stringify(listing), new Date().toISOString()],
    );
  }

  async getCachedListings(userId: string): Promise<unknown[]> {
    const rows = this.db.getAllSync<{ listing_json: string }>(
      'select listing_json from cached_listings where user_id = ? order by cached_at desc',
      [userId],
    );
    return rows.map((row) => JSON.parse(row.listing_json) as unknown);
  }
}
