import "server-only";
import { providerSettings } from "./data/provider-settings";
import { localJsonDb } from "./data/local-db";
import { localJsonAuth } from "./data/local-auth";
import { db_appwrite } from "@/DB/db/db_services/db_appwrite";
import { db_mongodb } from "@/DB/db/db_services/db_mongodb";
import type {
  BaseRecord,
  DbAtomicChange,
  DbAtomicOperation,
  DbContract,
} from "@/DB/db/db_contract";
import { validateInsert, validateRecord, validateUpdate } from "@/DB/validation";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import { resolveMiniAppIdForCollection } from "@/MainApp/adapters/db";
import { markSizeNeedsRecalculation, trackRecordChange, trackRecordChanges, trackRequest, type UsageEvent } from "@/MainApp/adapters/db/usage-tracker";

export { storage, MAX_STORAGE_FILE_BYTES } from "./adapters/storage";
export type { StorageContract, StoredFileContent, StoredFileMetadata, StoreFileInput } from "./adapters/storage";

type CollectionFacade = {
  get<T extends BaseRecord>(): Promise<T[]>;
  getById<T extends BaseRecord>(id: string): Promise<T | null>;
  create<T extends BaseRecord>(data: Partial<T>): Promise<T>;
  update<T extends object>(id: string, data: T): Promise<T & BaseRecord>;
  delete(id: string): Promise<void>;
};

export type DatabaseUsageEvent = {
  timestamp: number;
  provider: "local-json" | "appwrite" | "mongodb";
  appId: string;
  operation: "read" | "create" | "update" | "delete";
  ok: boolean;
  durationMs: number;
};

function recordDatabaseUsage(event: DatabaseUsageEvent & { collection: string }) {
  // Save metrics in the background so request logging does not slow page data.
  // The tracker serializes writes and logs failures without affecting the app.
  void trackRequest(event as UsageEvent).catch((error) => {
    console.error("[MainApp] Could not save database usage event.", error);
  });
}

// Keep MainApp writes on the same size path as migration writes.
async function updateTrackedSize(
  provider: DatabaseUsageEvent["provider"],
  collection: string,
  before: BaseRecord | null,
  after: BaseRecord | null,
) {
  try {
    await trackRecordChange(provider, collection, before, after);
  } catch (error) {
    // Keep the real database operation successful and repair the saved total.
    console.error(
      "[MainApp] Could not update the saved database size.",
      error,
    );
    await markSizeNeedsRecalculation(provider).catch(() => undefined);
  }
}

function logReadFailure(operation: string, collection: string, error: unknown): void {
  console.error("[MainApp] Database " + operation + " failed for \"" + collection + "\".", error);
}

async function withReadFallback<T>(operation: string, collection: string, fallback: T, read: () => Promise<T>): Promise<T> {
  try { return await read(); }
  catch (error) { logReadFailure(operation, collection, error); return fallback; }
}

async function getActiveDatabase(provider: "local-json" | "appwrite" | "mongodb"): Promise<DbContract> {
  if (provider === "appwrite") return db_appwrite;
  if (provider === "mongodb") return db_mongodb;
  return localJsonDb as unknown as DbContract;
}

function providerCollectionId(collection: string): string { return collection; }

/** Return one mini-app's active provider and availability in a single read. */
export async function getMiniAppDatabaseStatus(appId: string) {
  const app = MINI_APP_SWITCHES[appId];
  if (!app) return null;

  const { global, miniApp } = await providerSettings.getResolved(appId, {
    enabled: app.enabled,
    auth: "local_session",
  });

  if (!miniApp) return null;

  return {
    enabled: miniApp.enabled,
    database: miniApp.database,
    isAvailable: global.availableDatabases.includes(miniApp.database),
  };
}

async function resolveDatabaseForCollection(collection: string) {
  const appId = resolveMiniAppIdForCollection(collection);
  const app = MINI_APP_SWITCHES[appId];
  const settings = await providerSettings.getResolved(
    appId,
    app
      ? {
          enabled: app.enabled,
          auth: "local_session",
        }
      : undefined,
  );
  const provider = settings.miniApp?.database ?? settings.global.database;
  const enabled =
    (!settings.miniApp || settings.miniApp.enabled) &&
    settings.global.availableDatabases.includes(provider);

  return {
    db: await getActiveDatabase(provider),
    provider,
    appId: app ? appId : "main-app",
    enabled,
  };
}

async function runDatabaseOperation<T>(
  collection: string,
  operation: DatabaseUsageEvent["operation"],
  run: (database: DbContract, before: BaseRecord | null) => Promise<T>
): Promise<T> {
  const startedAt = Date.now();
  let provider: DatabaseUsageEvent["provider"] = "local-json";
  let appId = "main-app";
  try {
    const resolved = await resolveDatabaseForCollection(collection);
    provider = resolved.provider;
    appId = resolved.appId;
    if (!resolved.enabled) {
      throw new Error(
        "The " + provider + " database is disabled. An administrator must assign an enabled database to this mini-app."
      );
    }
    // Updates and deletes need the old record so we can subtract its exact size.
    let before: BaseRecord | null = null;
    const recordId = (run as typeof run & { recordId?: string }).recordId;
    let couldMeasureOldRecord = true;
    if ((operation === "update" || operation === "delete") && recordId) {
      try {
        before = await resolved.db.getById(collection, recordId);
      } catch (error) {
        // A failed measurement must not block the user's actual update/delete.
        couldMeasureOldRecord = false;
        console.error("[MainApp] Could not read the old record for size tracking.", error);
      }
    }

    const result = await run(resolved.db, before);
    const after = operation === "create" || operation === "update"
      ? result as BaseRecord
      : null;
    if (operation === "create" || (operation !== "read" && couldMeasureOldRecord && before)) {
      await updateTrackedSize(provider, collection, before, after);
    } else if ((operation === "update" || operation === "delete") && !couldMeasureOldRecord) {
      await markSizeNeedsRecalculation(provider).catch(() => undefined);
    }

    recordDatabaseUsage({
      timestamp: Date.now(), provider, appId, collection, operation, ok: true,
      durationMs: Date.now() - startedAt,
    });
    return result;
  } catch (error) {
    recordDatabaseUsage({
      timestamp: Date.now(), provider, appId, collection, operation, ok: false,
      durationMs: Date.now() - startedAt,
    });
    throw error;
  }
}

/** Save a record with its existing ID and update the size counter once. */
async function runUpsertOperation<T extends BaseRecord>(collection: string, record: T): Promise<T> {
  const startedAt = Date.now();
  let provider: DatabaseUsageEvent["provider"] = "local-json";
  let appId = "main-app";
  let before: BaseRecord | null = null;
  let measured = true;
  let operation: DatabaseUsageEvent["operation"] = "create";

  try {
    const validated = validateRecord(collection, record) as T;
    const resolved = await resolveDatabaseForCollection(collection);
    provider = resolved.provider;
    appId = resolved.appId;
    if (!resolved.enabled) throw new Error("The " + provider + " database is disabled.");

    try { before = await resolved.db.getById(collection, record.id); }
    catch (error) {
      measured = false;
      console.error("[MainApp] Could not read the old record before upsert.", error);
    }
    operation = before ? "update" : "create";

    const saved = resolved.db.upsert
      ? await resolved.db.upsert(collection, validated)
      : before
        ? await resolved.db.update(collection, record.id, validated)
        : await resolved.db.insert(collection, validated);

    if (measured) await updateTrackedSize(provider, collection, before, saved);
    else await markSizeNeedsRecalculation(provider).catch(() => undefined);

    recordDatabaseUsage({
      timestamp: Date.now(), provider, appId, collection, operation, ok: true,
      durationMs: Date.now() - startedAt,
    });
    return saved;
  } catch (error) {
    recordDatabaseUsage({
      timestamp: Date.now(), provider, appId, collection, operation, ok: false,
      durationMs: Date.now() - startedAt,
    });
    throw error;
  }
}

// Keep checkout changes on one provider and record every affected DB row.
async function runAtomicDatabaseOperations(
  operations: DbAtomicOperation[],
): Promise<DbAtomicChange[]> {
  if (!operations.length) {
    throw new Error("An atomic database update needs at least one operation.");
  }

  const startedAt = Date.now();
  const resolved = await resolveDatabaseForCollection(
    operations[0].collection,
  );

  if (!resolved.enabled) {
    throw new Error("The " + resolved.provider + " database is disabled.");
  }

  for (const operation of operations) {
    const targetApp = resolveMiniAppIdForCollection(operation.collection);
    const targetAppId = MINI_APP_SWITCHES[targetApp]
      ? targetApp
      : "main-app";

    if (targetAppId !== resolved.appId) {
      throw new Error(
        "One atomic update cannot span different mini-apps.",
      );
    }
  }

  if (!resolved.db.runAtomic) {
    throw new Error(
      "The selected database provider does not support safe atomic checkout. " +
      "No stock or order records were changed.",
    );
  }

  try {
    const changes = await resolved.db.runAtomic(operations);

    try {
      await trackRecordChanges(resolved.provider, changes);
    } catch (error) {
      console.error(
        "[MainApp] Could not update database sizes after atomic checkout.",
        error,
      );
      await markSizeNeedsRecalculation(resolved.provider).catch(
        () => undefined,
      );
    }

    const durationMs = Date.now() - startedAt;
    for (const operation of operations) {
      const eventOperation: DatabaseUsageEvent["operation"] =
        operation.kind === "insert"
          ? "create"
          : operation.kind === "delete"
            ? "delete"
            : "update";

      recordDatabaseUsage({
        timestamp: Date.now(),
        provider: resolved.provider,
        appId: resolved.appId,
        collection: operation.collection,
        operation: eventOperation,
        ok: true,
        durationMs,
      });
    }

    return changes;
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    for (const operation of operations) {
      const eventOperation: DatabaseUsageEvent["operation"] =
        operation.kind === "insert"
          ? "create"
          : operation.kind === "delete"
            ? "delete"
            : "update";

      recordDatabaseUsage({
        timestamp: Date.now(),
        provider: resolved.provider,
        appId: resolved.appId,
        collection: operation.collection,
        operation: eventOperation,
        ok: false,
        durationMs,
      });
    }

    throw error;
  }
}

export const db = new Proxy({} as DbContract & Record<string, CollectionFacade>, {
  get(_target, property: string | symbol) {
    if (typeof property !== "string") return undefined;
    if (property === "runAtomic") return runAtomicDatabaseOperations;
    if (property === "upsert") return <T extends BaseRecord>(collection: string, record: T): Promise<T> =>
      runUpsertOperation(collection, record);
    if (property === "getAll") return <T extends BaseRecord>(collection: string): Promise<T[]> =>
      runDatabaseOperation(collection, "read", (active) => active.getAll<T>(providerCollectionId(collection)));
    if (property === "getPage") return <T extends BaseRecord>(collection: string, offset: number, limit: number): Promise<T[]> =>
      runDatabaseOperation(collection, "read", async (active) => {
        if (active.getPage) return active.getPage<T>(providerCollectionId(collection), offset, limit);
        const rows = await active.getAll<T>(providerCollectionId(collection));
        return rows.slice(Math.max(0, offset), Math.max(0, offset) + Math.max(1, limit));
      });
    if (property === "getById") return <T extends BaseRecord>(collection: string, id: string): Promise<T | null> =>
      runDatabaseOperation(collection, "read", (active) => active.getById<T>(providerCollectionId(collection), id));
    if (property === "insert") return <T extends object>(collection: string, data: T) =>
      runDatabaseOperation(collection, "create", (active) => active.insert<T>(providerCollectionId(collection), validateInsert(collection, data) as T));
    if (property === "update") return <T extends object>(collection: string, id: string, data: T) => {
      const run = Object.assign(
        (active: DbContract, before: BaseRecord | null) => active.update<T>(providerCollectionId(collection), id, validateUpdate(collection, before as Record<string, unknown> | null, data) as T),
        { recordId: id }
      );
      return runDatabaseOperation(collection, "update", run);
    };
    if (property === "remove") return (collection: string, id: string) => {
      const run = Object.assign(
        (active: DbContract) => active.remove(providerCollectionId(collection), id),
        { recordId: id }
      );
      return runDatabaseOperation(collection, "delete", run);
    };
    return {
      get: <T extends BaseRecord>(): Promise<T[]> =>
        runDatabaseOperation(property, "read", (active) => active.getAll<T>(providerCollectionId(property))),
      getById: <T extends BaseRecord>(id: string): Promise<T | null> =>
        runDatabaseOperation(property, "read", (active) => active.getById<T>(providerCollectionId(property), id)),
      create: <T extends BaseRecord>(data: Partial<T>): Promise<T> =>
        runDatabaseOperation(property, "create", (active) => active.insert<Partial<T>>(providerCollectionId(property), validateInsert(property, data) as Partial<T>) as Promise<T>),
      update: <T extends object>(id: string, data: T): Promise<T & BaseRecord> => {
        const run = Object.assign(
          (active: DbContract, before: BaseRecord | null) => active.update<T>(providerCollectionId(property), id, validateUpdate(property, before as Record<string, unknown> | null, data) as T),
          { recordId: id }
        );
        return runDatabaseOperation(property, "update", run);
      },
      delete: (id: string): Promise<void> => {
        const run = Object.assign(
          (active: DbContract) => active.remove(providerCollectionId(property), id),
          { recordId: id }
        );
        return runDatabaseOperation(property, "delete", run);
      },
    };
  },
});

export const auth = {
  getCurrentUser: async () => withReadFallback("auth.getCurrentUser", "users", null, () => localJsonAuth.getCurrentUser()),
  login: (email: string, password: string) => localJsonAuth.login(email, password),
  register: (name: string, email: string, password: string) => localJsonAuth.register(name, email, password),
  logout: () => localJsonAuth.logout(),
  changePassword: (currentPassword: string, newPassword: string) => localJsonAuth.changePassword(currentPassword, newPassword),
  deleteAccount: () => localJsonAuth.deleteAccount(),
  hasAccess: (userRole: "public" | "user" | "admin" | "super_admin" | null | undefined, requiredRole: "public" | "user" | "admin" | "super_admin") => localJsonAuth.hasAccess(userRole, requiredRole),
  signIn: (email: string, password: string) => localJsonAuth.login(email, password),
  signUp: (name: string, email: string, password: string) => localJsonAuth.register(name, email, password),
  signOut: () => localJsonAuth.logout(),
};

export const services = { access: { hasAccess: (userRole: "public" | "user" | "admin" | "super_admin" | null | undefined, requiredRole: "public" | "user" | "admin" | "super_admin") => localJsonAuth.hasAccess(userRole, requiredRole) } };
export type AuthUser = NonNullable<Awaited<ReturnType<typeof auth.getCurrentUser>>>;
export type { BaseRecord, DbContract };