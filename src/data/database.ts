import * as SQLite from 'expo-sqlite';
import { getAppVariantConfig } from '../config/appVariant';
import { runMigrations, type SQLiteExecutor } from './migrations';

let dbInstance: SQLiteExecutor | null = null;

export async function getDatabase(dbNameOverride?: string): Promise<SQLiteExecutor> {
  if (dbInstance) return dbInstance;
  const dbName = dbNameOverride ?? getAppVariantConfig().dbName;
  const nativeDb = await SQLite.openDatabaseAsync(dbName);
  const executor: SQLiteExecutor = {
    execAsync: (source) => nativeDb.execAsync(source),
    runAsync: (source, ...params) => nativeDb.runAsync(source, ...(params as SQLite.SQLiteBindValue[])),
    getFirstAsync: <T,>(source: string, ...params: unknown[]) =>
      nativeDb.getFirstAsync<T>(source, ...(params as SQLite.SQLiteBindValue[])),
    getAllAsync: <T,>(source: string, ...params: unknown[]) =>
      nativeDb.getAllAsync<T>(source, ...(params as SQLite.SQLiteBindValue[])),
  };
  await runMigrations(executor);
  dbInstance = executor;
  return executor;
}
