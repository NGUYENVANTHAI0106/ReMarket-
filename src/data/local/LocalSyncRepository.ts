import { Platform } from 'react-native';
import { IndexedDBSyncRepository } from './indexeddb/IndexedDBSyncRepository';
import { SyncRepository } from '@/domain/sync/repositories/SyncRepository';

let nativeRepository: SyncRepository | null = null;

export function createLocalSyncRepository(): SyncRepository {
  if (Platform.OS === 'web') return new IndexedDBSyncRepository();
  if (!nativeRepository) {
    const { SQLiteSyncRepository } = require('./sqlite/SQLiteSyncRepository') as typeof import('./sqlite/SQLiteSyncRepository');
    nativeRepository = new SQLiteSyncRepository();
  }
  return nativeRepository;
}
