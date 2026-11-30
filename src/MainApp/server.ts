import "server-only";
import { providerSettings } from "./data/provider-settings";
import { localJsonDb } from "./data/local-db";
import { localJsonAuth } from "./data/local-auth";
import { db_appwrite } from "@/DB/db/db_services/db_appwrite";
import { db_mongodb } from "@/DB/db/db_services/db_mongodb";
import type { BaseRecord, DbContract } from "@/DB/db/db_contract";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";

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

const usageGlobal = globalThis as typeof globalThis & {
  __mainAppDatabaseUsageEvents?: DatabaseUsageEvent[];
};

function recordDatabaseUsage(event: DatabaseUsageEvent) {
  const events = usageGlobal.__mainAppDatabaseUsageEvents ?? [];
  events.push(event);
  // Keep a bounded in-memory window so metrics cannot grow without limit.
  if (events.length > 10000) events.splice(0, events.length - 10000);
  usageGlobal.__mainAppDatabaseUsageEvents = events;
}

export function getDatabaseUsageEvents(): DatabaseUsageEvent[] {
  return [...(usageGlobal.__mainAppDatabaseUsageEvents ?? [])];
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

async function resolveDatabaseForCollection(collection: string) {
  const entry = Object.entries(MINI_APP_SWITCHES).find(([, app]) =>
    (app.tablePrefix && collection.startsWith(app.tablePrefix)) || app.collections?.includes(collection)
  );
  const global = await providerSettings.get();
  if (entry) {
    const [appId, app] = entry;
    const settings = await providerSettings.getMiniApp(appId, {
      enabled: app.enabled, database: global.database, auth: "local_session",
    });
    return {
      db: await getActiveDatabase(settings.database),
      provider: settings.database,
      appId,
      enabled: global.availableDatabases.includes(settings.database),
    };
  }
  return {
    db: await getActiveDatabase(global.database),
    provider: global.database,
    appId: "main-app",
    enabled: global.availableDatabases.includes(global.database),
  };
}

async function runDatabaseOperation<T>(
  collection: string,
  operation: DatabaseUsageEvent["operation"],
  run: (database: DbContract) => Promise<T>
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
    const result = await run(resolved.db);
    recordDatabaseUsage({
      timestamp: Date.now(), provider, appId, operation, ok: true,
      durationMs: Date.now() - startedAt,
    });
    return result;
  } catch (error) {
    recordDatabaseUsage({
      timestamp: Date.now(), provider, appId, operation, ok: false,
      durationMs: Date.now() - startedAt,
    });
    throw error;
  }
}

export const db = new Proxy({} as DbContract & Record<string, CollectionFacade>, {
  get(_target, property: string | symbol) {
    if (typeof property !== "string") return undefined;
    if (property === "getAll") return <T extends BaseRecord>(collection: string): Promise<T[]> =>
      runDatabaseOperation(collection, "read", (active) => active.getAll<T>(providerCollectionId(collection)));
    if (property === "getById") return <T extends BaseRecord>(collection: string, id: string): Promise<T | null> =>
      runDatabaseOperation(collection, "read", (active) => active.getById<T>(providerCollectionId(collection), id));
    if (property === "insert") return <T extends object>(collection: string, data: T) =>
      runDatabaseOperation(collection, "create", (active) => active.insert<T>(providerCollectionId(collection), data));
    if (property === "update") return <T extends object>(collection: string, id: string, data: T) =>
      runDatabaseOperation(collection, "update", (active) => active.update<T>(providerCollectionId(collection), id, data));
    if (property === "remove") return (collection: string, id: string) =>
      runDatabaseOperation(collection, "delete", (active) => active.remove(providerCollectionId(collection), id));
    return {
      get: <T extends BaseRecord>(): Promise<T[]> =>
        runDatabaseOperation(property, "read", (active) => active.getAll<T>(providerCollectionId(property))),
      getById: <T extends BaseRecord>(id: string): Promise<T | null> =>
        runDatabaseOperation(property, "read", (active) => active.getById<T>(providerCollectionId(property), id)),
      create: <T extends BaseRecord>(data: Partial<T>): Promise<T> =>
        runDatabaseOperation(property, "create", (active) => active.insert<Partial<T>>(providerCollectionId(property), data) as Promise<T>),
      update: <T extends object>(id: string, data: T): Promise<T & BaseRecord> =>
        runDatabaseOperation(property, "update", (active) => active.update<T>(providerCollectionId(property), id, data)),
      delete: (id: string): Promise<void> =>
        runDatabaseOperation(property, "delete", (active) => active.remove(providerCollectionId(property), id)),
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