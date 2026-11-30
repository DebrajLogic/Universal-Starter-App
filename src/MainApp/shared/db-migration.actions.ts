"use server";
import { auth } from "@/MainApp/server";
import { providerSettings } from "@/MainApp/data/provider-settings";
import { getDbAdapterByKey, isDatabaseAdapterConfigured, type DatabaseAdapterKey } from "@/MainApp/adapters/db";
import type { BaseRecord } from "@/DB/db/db_contract";
import { validateRecord } from "@/DB/validation";

export type DatabaseKey = DatabaseAdapterKey;
export type MigrationMode = "copy" | "move";
type MigrationRecord = BaseRecord & Record<string, unknown>;

function stableSerialize(value: unknown): string {
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) return "[" + value.map(stableSerialize).join(",") + "]";
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return "{" + Object.keys(object).sort().map((key) => JSON.stringify(key) + ":" + stableSerialize(object[key])).join(",") + "}";
  }
  return JSON.stringify(value) ?? "undefined";
}

async function requireSuperAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "super_admin")) throw new Error("Only a Level 1 super_admin can access database migration.");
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
    const configured = isDatabaseAdapterConfigured(key);
    if (!configured) return {
      key, name, configured: false, connected: false,
      detail: key === "appwrite"
        ? "Missing APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY or APPWRITE_DATABASE_ID"
        : key === "mongodb" ? "Missing MONGODB_URI or MONGODB_DB_NAME" : "Not configured",
      collections: [], collectionCount: 0, recordCount: 0,
    };
    try {
      const adapter = await getDbAdapterByKey(key);
      const collections = (await adapter.getCollectionStats())
        .filter((item) => !item.name.startsWith("system."))
        .sort((a, b) => a.name.localeCompare(b.name));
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

    const source = await getDbAdapterByKey(sourceKey);
    const targets = await Promise.all(targetKeys.map(getDbAdapterByKey));
    for (const key of targetKeys) {
      if (!isDatabaseAdapterConfigured(key)) throw new Error(key + " is not configured.");
    }
    if (!isDatabaseAdapterConfigured(sourceKey)) throw new Error(sourceKey + " is not configured.");

    // Confirm every adapter is reachable before the first target write.
    await Promise.all(targets.map((target) => target.listCollections()));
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
        validateRecord(collection, record);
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
        collection, transferredCount: records.length, status: "failed", targetCounts: {},
      };
      results.push(summary);
      for (const target of targets) {
        for (const record of records) await target.upsert(collection, record);
        const copied = await target.db.getAll<MigrationRecord>(collection);
        const copiedIdCounts = new Map<string, number>();
        for (const record of copied) copiedIdCounts.set(record.id, (copiedIdCounts.get(record.id) ?? 0) + 1);
        const allSourceIdsExist = records.every((record) => copiedIdCounts.get(record.id) === 1);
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

    if (mode === "move") {
      // Re-read every source collection before deleting anything. If a live write
      // changed the source while copying, abort cleanup and keep every source row.
      for (const { collection, records } of snapshots) {
        const latest = await source.db.getAll<MigrationRecord>(collection);
        const originalById = new Map(records.map((record) => [record.id, stableSerialize(record)]));
        const unchanged = latest.length === records.length && latest.every((record) =>
          originalById.get(record.id) === stableSerialize(record)
        );
        if (!unchanged) throw new Error("Source collection " + collection + " changed during transfer. Source cleanup was cancelled; no source collection was cleared.");
      }

      // All targets and the unchanged source snapshot are verified. Only now is
      // the source eligible for cleanup. Pause app writes during Move for safety.
      for (const { collection, records } of snapshots) {
        const summary = results.find((item) => item.collection === collection)!;
        summary.status = "failed";
        summary.message = "Target verified. Source cleanup started; check this collection before retrying.";
        for (const record of records) {
          const current = await source.db.getById<MigrationRecord>(collection, record.id);
          if (!current || stableSerialize(current) !== stableSerialize(record)) {
            throw new Error("Source record " + record.id + " changed during cleanup in " + collection + ". Remaining source records were kept.");
          }
          await source.db.remove(collection, record.id);
        }
        const remaining = await source.db.getAll<MigrationRecord>(collection);
        if (remaining.length !== 0) {
          summary.status = "failed";
          throw new Error("Source cleanup verification failed for " + collection + ". Target copies are safe; some source records may remain.");
        }
        summary.status = "cleared";
        summary.message = undefined;
      }
    }

    // Change the active provider only after Copy is verified or Move cleanup completes.
    if (input.switchActive) await providerSettings.setDatabase(targetKeys[0]);

    return {
      ok: true, sourceKey, targetKeys, mode, results,
      activeDatabase: input.switchActive ? targetKeys[0] : undefined,
    };
  } catch (error) {
    return fail(error);
  }
}
