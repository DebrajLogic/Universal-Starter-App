import "server-only";

import type { BaseRecord, DbContract } from "@/DB/db/db_contract";
import { db_appwrite, listAppwriteCollections, countAppwriteRecords, canStoreAppwriteRecordId } from "@/DB/db/db_services/db_appwrite";
import { db_mongodb, listMongoCollections, countMongoRecords, canStoreMongoRecordId } from "@/DB/db/db_services/db_mongodb";
import { localJsonDb, listLocalJsonCollections, getLocalJsonCollectionStats } from "@/MainApp/data/local-db";

export type DatabaseAdapterKey = "local-json" | "appwrite" | "mongodb";
export type MainAppDatabaseAdapter = {
  key: DatabaseAdapterKey;
  db: DbContract;
  listCollections(): Promise<string[]>;
  getCollectionStats(): Promise<Array<{ name: string; count: number }>>;
  canStoreId(id: string): boolean;
  canStoreCollection(collection: string): boolean;
  upsert<T extends BaseRecord>(collection: string, record: T): Promise<void>;
};

export function isDatabaseAdapterConfigured(key: DatabaseAdapterKey): boolean {
  if (key === "local-json") return true;
  if (key === "appwrite") {
    return Boolean(process.env.APPWRITE_ENDPOINT && process.env.APPWRITE_PROJECT_ID &&
      process.env.APPWRITE_API_KEY && process.env.APPWRITE_DATABASE_ID);
  }
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_DB_NAME);
}

/** Build a server-side adapter on demand. No active-provider switch is changed. */
export async function getDbAdapterByKey(key: DatabaseAdapterKey): Promise<MainAppDatabaseAdapter> {
  if (key === "local-json") return {
    key,
    db: localJsonDb as unknown as DbContract,
    listCollections: listLocalJsonCollections,
    getCollectionStats: getLocalJsonCollectionStats,
    canStoreId: (id) => typeof id === "string" && id.trim().length > 0,
    canStoreCollection: (collection) => /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(collection),
    upsert: async (collection, record) => {
      if (!localJsonDb.upsert) throw new Error("Local JSON does not support migration upserts.");
      await localJsonDb.upsert(collection, record);
    },
  };

  if (key === "appwrite") return {
    key,
    db: db_appwrite,
    listCollections: listAppwriteCollections,
    getCollectionStats: async () => {
      const names = await listAppwriteCollections();
      return Promise.all(names.map(async (name) => ({ name, count: await countAppwriteRecords(name) })));
    },
    canStoreId: canStoreAppwriteRecordId,
    canStoreCollection: (collection) => /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(collection),
    upsert: async (collection, record) => {
      if (!db_appwrite.upsert) throw new Error("Appwrite does not support migration upserts.");
      await db_appwrite.upsert(collection, record);
    },
  };

  if (key === "mongodb") return {
    key,
    db: db_mongodb,
    listCollections: listMongoCollections,
    getCollectionStats: async () => {
      const names = await listMongoCollections();
      return Promise.all(names.filter((name) => !name.startsWith("system.")).map(async (name) => ({ name, count: await countMongoRecords(name) })));
    },
    canStoreId: canStoreMongoRecordId,
    canStoreCollection: (collection) => /^[a-zA-Z0-9_-]+$/.test(collection),
    upsert: async (collection, record) => {
      if (!db_mongodb.upsert) throw new Error("MongoDB does not support migration upserts.");
      await db_mongodb.upsert(collection, record);
    },
  };

  throw new Error("Unknown database adapter: " + String(key));
}
