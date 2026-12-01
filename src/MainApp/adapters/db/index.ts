import "server-only";

import type { BaseRecord, DbContract } from "@/DB/db/db_contract";
import { db_appwrite, listAppwriteCollections, countAppwriteRecords, canStoreAppwriteRecordId } from "@/DB/db/db_services/db_appwrite";
import { db_mongodb, listMongoCollections, countMongoRecords, canStoreMongoRecordId } from "@/DB/db/db_services/db_mongodb";
import { localJsonDb, listLocalJsonCollections, getLocalJsonCollectionStats } from "@/MainApp/data/local-db";
import { markSizeNeedsRecalculation, trackRequest, trackSize, type UsageOperation, type UsageProvider } from "./usage-tracker";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import { validateInsert, validateUpdate } from "@/DB/validation";

export type DatabaseAdapterKey = "local-json" | "appwrite" | "mongodb";
/** Match every collection to the mini-app that owns its records. */
export function resolveMiniAppIdForCollection(collection: string): string {
  return (
    Object.entries(MINI_APP_SWITCHES).find(([, app]) =>
      (app.tablePrefix && collection.startsWith(app.tablePrefix)) ||
      app.collections?.includes(collection),
    )?.[0] ?? "main-app"
  );
}

export type MainAppDatabaseAdapter = {
  key: DatabaseAdapterKey;
  db: DbContract;
  listCollections(): Promise<string[]>;
  getCollectionStats(): Promise<Array<{ name: string; count: number }>>;
  canStoreId(id: string): boolean;
  canStoreCollection(collection: string): boolean;
  upsert<T extends BaseRecord>(collection: string, record: T): Promise<void>;
};

/**
 * Wrap direct adapter access used by migrations and admin tools.
 * Normal app features use MainApp/server.ts; this wrapper keeps trusted
 * migration reads and writes in the same usage and size tracking system.
 */
function trackAdapter(key: DatabaseAdapterKey, raw: DbContract): DbContract {
  const bytes = (record: unknown) =>
    Buffer.byteLength(JSON.stringify(record) ?? "null", "utf8");

  async function run<T>(
    collection: string,
    operation: UsageOperation,
    work: (before: BaseRecord | null) => Promise<T>,
    recordId?: string
  ): Promise<T> {
    const startedAt = Date.now();
    const appId = resolveMiniAppIdForCollection(collection);
    let before: BaseRecord | null = null;
    let measured = true;
    try {
      if ((operation === "update" || operation === "delete") && recordId) {
        try { before = await raw.getById(collection, recordId); }
        catch { measured = false; }
      }
      const result = await work(before);
      if (operation !== "read") {
        const after = operation === "create" || operation === "update" ? result as BaseRecord : null;
        if (operation === "create" || (measured && before)) {
          await trackSize(
            key as UsageProvider,
            appId,
            (after ? bytes(after) : 0) - (before ? bytes(before) : 0),
            (after ? 1 : 0) - (before ? 1 : 0)
          ).catch(() => markSizeNeedsRecalculation(key as UsageProvider));
        } else if (!measured) {
          await markSizeNeedsRecalculation(key as UsageProvider).catch(() => undefined);
        }
      }
      void trackRequest({
        timestamp: Date.now(), provider: key as UsageProvider, appId,
        collection, operation, ok: true, durationMs: Date.now() - startedAt,
      }).catch((error) => console.error("[MainApp] Could not save database usage event.", error));
      return result;
    } catch (error) {
      void trackRequest({
        timestamp: Date.now(), provider: key as UsageProvider, appId,
        collection, operation, ok: false, durationMs: Date.now() - startedAt,
      }).catch((trackingError) => console.error("[MainApp] Could not save database usage event.", trackingError));
      throw error;
    }
  }

  return {
    getAll: <T extends BaseRecord>(collection: string) =>
      run(collection, "read", () => raw.getAll<T>(collection)),
    getPage: raw.getPage
      ? <T extends BaseRecord>(collection: string, offset: number, limit: number) =>
          run(collection, "read", () => raw.getPage!(collection, offset, limit))
      : undefined,
    getById: <T extends BaseRecord>(collection: string, id: string) =>
      run(collection, "read", () => raw.getById<T>(collection, id)),
    insert: <T extends object>(collection: string, data: T) =>
      run(collection, "create", () => raw.insert<T>(collection, validateInsert(collection, data) as T)),
    update: <T extends object>(collection: string, id: string, data: T) =>
      run(collection, "update", (before) => raw.update<T>(collection, id, validateUpdate(collection, before as Record<string, unknown> | null, data) as T), id),
    remove: (collection: string, id: string) =>
      run(collection, "delete", () => raw.remove(collection, id), id),
    upsert: raw.upsert
      ? async <T extends BaseRecord>(collection: string, record: T): Promise<T> => {
          const startedAt = Date.now();
          const appId = resolveMiniAppIdForCollection(collection);
          let before: BaseRecord | null = null;
          let measured = true;
          try { before = await raw.getById(collection, record.id); }
          catch { measured = false; }

          try {
            // Migration upserts preserve existing source records as-is.
            // Domain validation belongs to normal app writes, not data transfer.
            const saved = await raw.upsert!(collection, record);
            const operation: UsageOperation = before ? "update" : "create";
            if (measured) {
              await trackSize(
                key as UsageProvider,
                appId,
                bytes(saved) - (before ? bytes(before) : 0),
                before ? 0 : 1
              ).catch(() => markSizeNeedsRecalculation(key as UsageProvider));
            } else {
              await markSizeNeedsRecalculation(key as UsageProvider).catch(() => undefined);
            }
            void trackRequest({
              timestamp: Date.now(), provider: key as UsageProvider, appId,
              collection, operation, ok: true, durationMs: Date.now() - startedAt,
            }).catch((error) => console.error("[MainApp] Could not save database usage event.", error));
            return saved;
          } catch (error) {
            void trackRequest({
              timestamp: Date.now(), provider: key as UsageProvider, appId,
              collection, operation: before ? "update" : "create", ok: false,
              durationMs: Date.now() - startedAt,
            }).catch((trackingError) => console.error("[MainApp] Could not save database usage event.", trackingError));
            throw error;
          }
        }
      : undefined,
  };
}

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
  if (key === "local-json") {
    const trackedDb = trackAdapter(key, localJsonDb as unknown as DbContract);
    return {
    key,
    db: trackedDb,
    listCollections: listLocalJsonCollections,
    getCollectionStats: getLocalJsonCollectionStats,
    canStoreId: (id) => typeof id === "string" && id.trim().length > 0,
    canStoreCollection: (collection) => /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(collection),
    upsert: async (collection, record) => {
      if (!trackedDb.upsert) throw new Error("Local JSON does not support migration upserts.");
      await trackedDb.upsert(collection, record);
    },
  };
  }

  if (key === "appwrite") {
    const trackedDb = trackAdapter(key, db_appwrite);
    return {
    key,
    db: trackedDb,
    listCollections: listAppwriteCollections,
    getCollectionStats: async () => {
      const names = await listAppwriteCollections();
      return Promise.all(names.map(async (name) => ({ name, count: await countAppwriteRecords(name) })));
    },
    canStoreId: canStoreAppwriteRecordId,
    canStoreCollection: (collection) => /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(collection),
    upsert: async (collection, record) => {
      if (!trackedDb.upsert) throw new Error("Appwrite does not support migration upserts.");
      await trackedDb.upsert(collection, record);
    },
  };
  }

  if (key === "mongodb") {
    const trackedDb = trackAdapter(key, db_mongodb);
    return {
    key,
    db: trackedDb,
    listCollections: listMongoCollections,
    getCollectionStats: async () => {
      const names = await listMongoCollections();
      return Promise.all(names.filter((name) => !name.startsWith("system.")).map(async (name) => ({ name, count: await countMongoRecords(name) })));
    },
    canStoreId: canStoreMongoRecordId,
    canStoreCollection: (collection) => /^[a-zA-Z0-9_-]+$/.test(collection),
    upsert: async (collection, record) => {
      if (!trackedDb.upsert) throw new Error("MongoDB does not support migration upserts.");
      await trackedDb.upsert(collection, record);
    },
  };
  }

  throw new Error("Unknown database adapter: " + String(key));
}
