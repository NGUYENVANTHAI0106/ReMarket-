import { IndexedDBSyncRepository } from './indexeddb/IndexedDBSyncRepository';
import { SyncRepository } from '@/domain/sync/repositories/SyncRepository';

export function createLocalSyncRepository(): SyncRepository {
  return new IndexedDBSyncRepository();
}
