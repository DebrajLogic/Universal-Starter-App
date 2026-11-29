"use server";

import "server-only";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import { localJsonDb, listLocalJsonCollections } from "@/MainApp/data/local-db";
import { providerSettings } from "@/MainApp/data/provider-settings";
import { db_appwrite, listAppwriteCollections, upsertAppwriteRecord, canStoreAppwriteRecordId } from "@/DB/db/db_services/db_appwrite";
import { db_mongodb, listMongoCollections, upsertMongoRecord, canStoreMongoRecordId } from "@/DB/db/db_services/db_mongodb";
import type { BaseRecord, DbContract } from "@/DB/db/db_contract";

export type DatabaseKey = "local-json" | "appwrite" | "mongodb";
export type MigrationMode = "copy" | "move";
type MigrationRecord = BaseRecord & Record<string, unknown>;
type Adapter = {
  key: DatabaseKey;
  db: DbContract;
  listCollections(): Promise<string[]>;
  upsert(collection: string, record: MigrationRecord): Promise<void>;
  canStoreId(id: string): boolean;
  canStoreCollection(collection: string): boolean;
};

function isConfigured(key: DatabaseKey): boolean {
  if (key === "local-json") return true;
  if (key === "appwrite") return Boolean(process.env.APPWRITE_ENDPOINT && process.env.APPWRITE_PROJECT_ID && process.env.APPWRITE_API_KEY && process.env.APPWRITE_DATABASE_ID);
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_DB_NAME);
}

export async function getDatabaseAdapterByKey(key: DatabaseKey): Promise<Adapter> {
  if (key === "local-json") return {
    key, db: localJsonDb as unknown as DbContract, listCollections: listLocalJsonCollections,
    upsert: async (collection, record) => { await localJsonDb.upsert(collection, record); },
    canStoreId: (id) => typeof id === "string" && id.length > 0,
    canStoreCollection: (collection) => /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(collection),
  };
  if (key === "appwrite") return {
    key, db: db_appwrite, listCollections: listAppwriteCollections, upsert: upsertAppwriteRecord,
    canStoreId: canStoreAppwriteRecordId,
    canStoreCollection: (collection) => /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(collection),
  };
  return {
    key, db: db_mongodb, listCollections: listMongoCollections, upsert: upsertMongoRecord,
    canStoreId: canStoreMongoRecordId,
    canStoreCollection: (collection) => /^[a-zA-Z0-9_-]+$/.test(collection),
  };
}

async function requireSuperAdmin() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || user.role !== "super_admin") throw new Error("Only a Level 1 super_admin can access database migration.");
  return user;
}

export type DatabaseInventoryItem = {
  key: DatabaseKey;
  name: string;
  configured: boolean;
  connected: boolean;
  detail: string;
  collections: Array<{ name: string; count: number }>;
  collectionCount: number;
  recordCount: number;
};

export async function getDatabaseMigrationInventory(): Promise<DatabaseInventoryItem[]> {
  await requireSuperAdmin();
  const definitions: Array<{ key: DatabaseKey; name: string }> = [
    { key: "local-json", name: "Local JSON" },
    { key: "appwrite", name: "Appwrite Cloud" },
    { key: "mongodb", name: "MongoDB Atlas" },
  ];
  return Promise.all(definitions.map(async ({ key, name }) => {
    const configured = isConfigured(key);
    if (!configured) return {
      key, name, configured: false, connected: false,
      detail: key === "appwrite"
        ? "Missing APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY or APPWRITE_DATABASE_ID"
        : key === "mongodb" ? "Missing MONGODB_URI or MONGODB_DB_NAME" : "Not configured",
      collections: [], collectionCount: 0, recordCount: 0,
    };
    try {
      const adapter = await getDatabaseAdapterByKey(key);
      const names = (await adapter.listCollections()).filter((name) => !name.startsWith("system."));
      const collections = await Promise.all(names.map(async (name) => ({
        name,
        count: (await adapter.db.getAll<MigrationRecord>(name)).length,
      })));
      return {
        key, name, configured: true, connected: true, detail: "Connection verified",
        collections, collectionCount: collections.length,
        recordCount: collections.reduce((total, item) => total + item.count, 0),
      };
    } catch (error) {
      return {
        key, name, configured: true, connected: false,
        detail: error instanceof Error ? error.message : "Connection check failed",
        collections: [], collectionCount: 0, recordCount: 0,
      };
    }
  }));
}

export type MigrationCollectionResult = {
  collection: string;
  transferredCount: number;
  status: "copied" | "verified" | "failed" | "cleared";
  targetCounts: Record<string, number>;
  message?: string;
};

export type MigrationResult = {
  ok: boolean;
  sourceKey: DatabaseKey;
  targetKeys: DatabaseKey[];
  mode: MigrationMode;
  results: MigrationCollectionResult[];
  error?: string;
  activeDatabase?: DatabaseKey;
};

export async function runDatabaseMigration(input: {
  sourceKey: DatabaseKey;
  targetKeys: DatabaseKey[];
  mode: MigrationMode;
  switchActive?: boolean;
}): Promise<MigrationResult> {
  await requireSuperAdmin();
  const { sourceKey, mode } = input;
  const targetKeys = [...new Set(input.targetKeys)];
  const results: MigrationCollectionResult[] = [];
  const fail = (error: unknown): MigrationResult => ({
    ok: false, sourceKey, targetKeys, mode, results,
    error: error instanceof Error ? error.message : "Database migration failed.",
  });

  try {
    if (!["local-json", "appwrite", "mongodb"].includes(sourceKey)) throw new Error("Choose a valid source database.");
    if (mode !== "copy" && mode !== "move") throw new Error("Choose Copy or Move.");
    if (targetKeys.length === 0) throw new Error("Add at least one target database.");
    if (targetKeys.length > 2) throw new Error("Choose no more than two target databases.");
    if (targetKeys.includes(sourceKey)) throw new Error("The source database cannot also be a target.");
    if (targetKeys.some((key) => !["local-json", "appwrite", "mongodb"].includes(key))) throw new Error("A target database is not supported.");
    if (input.switchActive && targetKeys.length !== 1) throw new Error("Choose exactly one target to switch the active MainApp database.");

    const source = await getDatabaseAdapterByKey(sourceKey);
    const targets = await Promise.all(targetKeys.map(getDatabaseAdapterByKey));
    for (const key of targetKeys) {
      if (!isConfigured(key)) throw new Error(key + " is not configured.");
    }
    if (!isConfigured(sourceKey)) throw new Error(sourceKey + " is not configured.");

    const collectionNames = (await source.listCollections()).filter((name) => !name.startsWith("system."));
    const snapshots: Array<{ collection: string; records: MigrationRecord[] }> = [];
    for (const collection of collectionNames) {
      if (!source.canStoreCollection(collection)) throw new Error("Unsupported source collection name: " + collection);
      const records = await source.db.getAll<MigrationRecord>(collection);
      const ids = new Set<string>();
      for (const record of records) {
        if (!record || typeof record.id !== "string" || !record.id.trim()) throw new Error("A record in " + collection + " has no valid ID.");
        if (ids.has(record.id)) throw new Error("Duplicate source ID found in " + collection + ": " + record.id);
        ids.add(record.id);
        for (const target of targets) {
          if (!target.canStoreCollection(collection)) throw new Error(target.key + " cannot store collection name " + collection + ".");
          if (!target.canStoreId(record.id)) throw new Error(target.key + " cannot preserve record ID " + record.id + " in " + collection + ". No data has been changed.");
        }
      }
      snapshots.push({ collection, records });
    }

    // Copy to every target first. A failure leaves every source record untouched.
    for (const { collection, records } of snapshots) {
      const summary: MigrationCollectionResult = {
        collection, transferredCount: records.length, status: "copied", targetCounts: {},
      };
      results.push(summary);
      for (const target of targets) {
        for (const record of records) await target.upsert(collection, record);
        const copied = await target.db.getAll<MigrationRecord>(collection);
        const copiedIds = new Set(copied.map((record) => record.id));
        const allSourceIdsExist = records.every((record) => copiedIds.has(record.id));
        const exactCount = copied.length === records.length;
        if (!allSourceIdsExist || (mode === "move" && !exactCount)) {
          summary.status = "failed";
          throw new Error(
            target.key + " verification failed for " + collection +
            ". Source has " + records.length + " records; target has " + copied.length +
            ". The source has not been cleared."
          );
        }
        summary.targetCounts[target.key] = copied.length;
      }
      summary.status = mode === "move" ? "verified" : "copied";
    }

    // Switch only after all targets pass verification, and before any source deletion.
    if (input.switchActive) {
      const targetKey = targetKeys[0];
      await providerSettings.setDatabase(targetKey);
    }

    if (mode === "move") {
      // All targets have been verified. Only now is the source eligible for cleanup.
      for (const { collection, records } of snapshots) {
        const summary = results.find((item) => item.collection === collection)!;
        for (const record of records) await source.db.remove(collection, record.id);
        const remaining = await source.db.getAll<MigrationRecord>(collection);
        if (remaining.length !== 0) {
          summary.status = "failed";
          throw new Error("Source cleanup verification failed for " + collection + ". Target copies are safe; some source records may remain.");
        }
        summary.status = "cleared";
      }
    }

    return {
      ok: true, sourceKey, targetKeys, mode, results,
      activeDatabase: input.switchActive ? targetKeys[0] : undefined,
    };
  } catch (error) {
    return fail(error);
  }
}
