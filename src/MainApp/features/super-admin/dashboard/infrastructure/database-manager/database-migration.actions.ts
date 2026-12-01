import "server-only";

import { auth } from "@/MainApp/server";
import { providerSettings } from "@/MainApp/data/provider-settings";
import { getDbAdapterByKey, isDatabaseAdapterConfigured, type DatabaseAdapterKey } from "@/MainApp/adapters/db";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import type { BaseRecord } from "@/DB/db/db_contract";

export type ManagedMigrationMode = "copy" | "move" | "update" | "delete";
export type ManagedMigrationScope =
  | { type: "all" }
  | { type: "app"; appId: string };
type MigrationRecord = BaseRecord & Record<string, unknown>;

export type ManagedMigrationResult = {
  collection: string;
  transferredCount: number;
  status: "copied" | "updated" | "verified" | "failed" | "cleared";
  targetCounts: Record<string, number>;
  message?: string;
};

export type MigrationProgress = {
  step: 1 | 2 | 3 | 4 | 5;
  title: string;
  detail?: string;
  current?: number;
  total?: number;
  collection?: string;
};

export type ManagedDatabaseOperationResult = {
  ok: boolean;
  sourceKey: DatabaseAdapterKey;
  targetKeys: DatabaseAdapterKey[];
  mode: ManagedMigrationMode;
  scope: ManagedMigrationScope;
  results: ManagedMigrationResult[];
  error?: string;
};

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
  if (!user || !auth.hasAccess(user.role, "super_admin") || user.role !== "super_admin") {
    throw new Error("Only a Super Admin can manage database data.");
  }
}

function selectCollections(collectionNames: string[], scope: ManagedMigrationScope): string[] {
  if (scope.type === "all") return collectionNames;
  const app = MINI_APP_SWITCHES[scope.appId];
  if (!app) throw new Error("Choose a valid mini-app.");
  if (app.collections?.length) {
    return collectionNames.filter((name) => app.collections!.includes(name));
  }
  if (app.tablePrefix) {
    return collectionNames.filter((name) => name.startsWith(app.tablePrefix));
  }
  throw new Error("This mini-app does not define its database collections yet.");
}

export async function runManagedDatabaseOperation(input: {
  sourceKey: DatabaseAdapterKey;
  targetKeys: DatabaseAdapterKey[];
  mode: ManagedMigrationMode;
  scope: ManagedMigrationScope;
  switchActive?: boolean;
  onProgress?: (progress: MigrationProgress) => void;
}): Promise<ManagedDatabaseOperationResult> {
  await requireSuperAdmin();
  const { sourceKey, mode, scope } = input;
  const targetKeys = [...new Set(input.targetKeys)];
  const results: ManagedMigrationResult[] = [];
  const fail = (error: unknown): ManagedDatabaseOperationResult => ({
    ok: false, sourceKey, targetKeys, mode, scope, results,
    error: error instanceof Error ? error.message : "Database operation failed.",
  });

  try {
    const supported: DatabaseAdapterKey[] = ["local-json", "appwrite", "mongodb"];
    if (!supported.includes(sourceKey)) throw new Error("Choose a valid source database.");
    if (!["copy", "move", "update", "delete"].includes(mode)) throw new Error("Choose a valid operation.");
    if (!isDatabaseAdapterConfigured(sourceKey)) throw new Error(sourceKey + " is not configured.");
    if (mode === "delete" && targetKeys.length) throw new Error("Delete uses one database and does not need a target.");
    if (mode !== "delete" && targetKeys.length === 0) throw new Error("Choose at least one target database.");
    if (targetKeys.length > 2) throw new Error("Choose no more than two target databases.");
    if (targetKeys.includes(sourceKey)) throw new Error("The source database cannot also be a target.");
    if (targetKeys.some((key) => !supported.includes(key))) throw new Error("A target database is not supported.");
    if (input.switchActive && (mode === "delete" || targetKeys.length !== 1)) {
      throw new Error("Choose exactly one target database to switch the active MainApp database.");
    }
    if (input.switchActive) {
      const currentSettings = await providerSettings.get();
      if (!currentSettings.availableDatabases.includes(targetKeys[0])) {
        throw new Error("The target database is disabled. Enable it before making it the active MainApp database.");
      }
    }

    input.onProgress?.({
      step: 1,
      title: "Connecting to source",
      detail: sourceKey,
    });
    const source = await getDbAdapterByKey(sourceKey);
    input.onProgress?.({
      step: 2,
      title: mode === "delete"
        ? "Preparing source operation"
        : "Connecting to destination",
      detail: targetKeys.join(", ") || "Source-only operation",
    });
    const targetAdapters = await Promise.all(targetKeys.map(async (key) => {
      if (!isDatabaseAdapterConfigured(key)) throw new Error(key + " is not configured.");
      return getDbAdapterByKey(key);
    }));
    if (mode === "delete") {
      input.onProgress?.({
        step: 3,
        title: "Reading source collections",
      });
      const names = selectCollections(
        (await source.listCollections()).filter((name) => !name.startsWith("system.")),
        scope
      );
      if (!names.length) throw new Error("No collections were found for this selection.");
      let deletedCollections = 0;
      for (const collection of names) {
        const records = await source.db.getAll<MigrationRecord>(collection);
        input.onProgress?.({
          step: 4,
          title: "Deleting records",
          collection,
          current: 0,
          total: records.length,
        });
        const summary: ManagedMigrationResult = {
          collection, transferredCount: records.length, status: "failed", targetCounts: {},
        };
        results.push(summary);
        for (const [index, record] of records.entries()) {
          await source.db.remove(collection, record.id);
          input.onProgress?.({
            step: 4,
            title: "Deleting records",
            collection,
            current: index + 1,
            total: records.length,
          });
        }
        input.onProgress?.({
          step: 4,
          title: "Deleting records",
          collection,
          detail: "Verifying collection",
        });
        const remaining = await source.db.getAll<MigrationRecord>(collection);
        if (remaining.length) throw new Error("Delete verification failed for " + collection + ". " + remaining.length + " records remain.");
        summary.status = "cleared";
        deletedCollections += 1;
      }
      input.onProgress?.({
        step: 5,
        title: "Verifying deleted records",
        detail: deletedCollections + " of " + names.length +
          " collections verified",
      });
      return { ok: true, sourceKey, targetKeys, mode, scope, results };
    }

    await Promise.all(targetAdapters.map((target) => target.listCollections()));
    input.onProgress?.({
      step: 3,
      title: "Reading source collections",
    });
    const names = selectCollections(
      (await source.listCollections()).filter((name) => !name.startsWith("system.")),
      scope
    );
    if (!names.length) throw new Error("No collections were found for this selection.");

    const snapshots: Array<{ collection: string; records: MigrationRecord[] }> = [];
    for (const collection of names) {
      if (!source.canStoreCollection(collection)) throw new Error("Unsupported source collection name: " + collection);
      const records = await source.db.getAll<MigrationRecord>(collection);
      const ids = new Set<string>();
      for (const record of records) {
        if (!record || typeof record.id !== "string" || !record.id.trim()) {
          throw new Error("A record in " + collection + " has no valid ID.");
        }
        if (ids.has(record.id)) throw new Error("Duplicate source ID found in " + collection + ": " + record.id);
        ids.add(record.id); 
        for (const target of targetAdapters) {
          if (!target.canStoreCollection(collection)) throw new Error(target.key + " cannot store collection " + collection + ".");
          if (!target.canStoreId(record.id)) throw new Error(target.key + " cannot preserve record ID " + record.id + ".");
        }
      }
      snapshots.push({ collection, records });
      input.onProgress?.({
        step: 3,
        title: "Reading source collections",
        collection,
        current: snapshots.length,
        total: names.length,
        detail: records.length + " records found",
      });
    }
    const totalRecords = snapshots.reduce(
      (sum, item) => sum + item.records.length,
      0
    ) * targetAdapters.length;
    let processedRecords = 0;
    input.onProgress?.({
      step: 4,
      title: mode === "update" ? "Updating records" : "Copying records",
      current: 0,
      total: totalRecords,
    });

    // Copy and Move upsert every source record. Update changes only IDs already
    // present at the destination. Destination-only records are always kept.
    for (const { collection, records } of snapshots) {
      const summary: ManagedMigrationResult = {
        collection, transferredCount: 0, status: "failed", targetCounts: {},
      };
      results.push(summary);
      for (const target of targetAdapters) {
        let changed = 0;
        const updatedIds = new Set<string>();
        for (const record of records) {
          const existing = await target.db.getById<MigrationRecord>(collection, record.id);
          // Update touches matching IDs only. Copy and Move retain the existing
          // migration behavior: upsert every source record into the destination.
          if (mode === "update" && !existing) {
            processedRecords += 1;
            input.onProgress?.({
              step: 4,
              title: "Updating records",
              collection,
              current: processedRecords,
              total: totalRecords,
            });
            continue;
          }
          await target.upsert(collection, record);
          changed += 1;
          processedRecords += 1;
          input.onProgress?.({
            step: 4,
            title: mode === "update" ? "Updating records" : "Copying records",
            collection,
            current: processedRecords,
            total: totalRecords,
          });
          if (mode === "update") updatedIds.add(record.id);
        }
        input.onProgress?.({
          step: 4,
          title: mode === "update" ? "Updating records" : "Copying records",
          collection,
          detail: "Verifying " + target.key,
        });
        const copied = await target.db.getAll<MigrationRecord>(collection);
        const byId = new Map(copied.map((record) => [record.id, record]));
        const copiedIdCounts = new Map<string, number>();
        for (const record of copied) copiedIdCounts.set(record.id, (copiedIdCounts.get(record.id) ?? 0) + 1);
        const valid = mode === "update"
          ? [...updatedIds].every((id) => {
              const sourceRecord = records.find((record) => record.id === id);
              const targetRecord = byId.get(id);
              return Boolean(sourceRecord && targetRecord && copiedIdCounts.get(id) === 1 &&
                stableSerialize(targetRecord) === stableSerialize(sourceRecord));
            })
          : records.every((record) => copiedIdCounts.get(record.id) === 1);
        const exactCount = mode !== "move" || copied.length === records.length;
        if (!valid || !exactCount) {
          throw new Error(target.key + " verification failed for " + collection + ". Source records were kept.");
        }
        summary.targetCounts[target.key] = copied.length;
        summary.transferredCount = Math.max(summary.transferredCount, changed);
      }
      summary.status = mode === "copy" ? "copied" : mode === "update" ? "updated" : "verified";
    }

    input.onProgress?.({
      step: 5,
      title: "Verifying copied records",
      detail: "All destination collections verified",
    });

    if (mode === "move") {
      input.onProgress?.({
        step: 5,
        title: "Verifying copied records",
        detail: "Checking source before cleanup",
      });
      // Do not clear the source if any record changed while targets were being written.
      for (const { collection, records } of snapshots) {
        const latest = await source.db.getAll<MigrationRecord>(collection);
        const original = new Map(records.map((record) => [record.id, stableSerialize(record)]));
        const unchanged = latest.length === records.length && latest.every((record) =>
          original.get(record.id) === stableSerialize(record)
        );
        if (!unchanged) throw new Error("Source collection " + collection + " changed during transfer. Source cleanup was cancelled.");
      }
      for (const { collection, records } of snapshots) {
        const summary = results.find((item) => item.collection === collection)!;
        summary.status = "failed";
        summary.message = "Targets verified. Source cleanup started; check this collection before retrying.";
        for (const record of records) {
          const current = await source.db.getById<MigrationRecord>(collection, record.id);
          if (!current || stableSerialize(current) !== stableSerialize(record)) {
            throw new Error("Source record " + record.id + " changed during cleanup in " + collection + ". Remaining records were kept.");
          }
          await source.db.remove(collection, record.id);
        }
        const remaining = await source.db.getAll<MigrationRecord>(collection);
        if (remaining.length) throw new Error("Source cleanup verification failed for " + collection + ".");
        summary.status = "cleared";
        summary.message = undefined;
      }
    }

    if (input.switchActive) await providerSettings.setDatabase(targetKeys[0]);

    return { ok: true, sourceKey, targetKeys, mode, scope, results };
  } catch (error) {
    return fail(error);
  }
}
