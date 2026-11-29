import "server-only";
import { providerSettings } from "./data/provider-settings";
import { localJsonDb } from "./data/local-db";
import { localJsonAuth } from "./data/local-auth";
import { db_appwrite } from "@/DB/db/db_services/db_appwrite";
import type { BaseRecord, DbContract } from "@/DB/db/db_contract";

type CollectionFacade = {
  get<T extends BaseRecord>(): Promise<T[]>;
  getById<T extends BaseRecord>(id: string): Promise<T | null>;
  create<T extends BaseRecord>(data: Partial<T>): Promise<T>;
  update<T extends object>(id: string, data: T): Promise<T & BaseRecord>;
  delete(id: string): Promise<void>;
};

function logReadFailure(operation: string, collection: string, error: unknown): void {
  console.error("[MainApp] Database " + operation + " failed for \"" + collection + "\".", error);
}

async function withReadFallback<T>(operation: string, collection: string, fallback: T, read: () => Promise<T>): Promise<T> {
  try { return await read(); }
  catch (error) { logReadFailure(operation, collection, error); return fallback; }
}

async function getActiveDatabase(provider: "local-json" | "appwrite"): Promise<DbContract> {
  return provider === "appwrite" ? db_appwrite : localJsonDb as unknown as DbContract;
}

function providerCollectionId(collection: string): string { return collection; }

export const db = new Proxy({} as DbContract & Record<string, CollectionFacade>, {
  get(_target, property: string | symbol) {
    if (typeof property !== "string") return undefined;
    if (property === "getAll") return async <T extends BaseRecord>(collection: string): Promise<T[]> =>
      withReadFallback("getAll", collection, [], async () => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.getAll<T>(providerCollectionId(collection));
      });
    if (property === "getById") return async <T extends BaseRecord>(collection: string, id: string): Promise<T | null> =>
      withReadFallback("getById", collection, null, async () => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.getById<T>(providerCollectionId(collection), id);
      });
    if (property === "insert") return async <T extends object>(collection: string, data: T) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.insert<T>(providerCollectionId(collection), data);
    };
    if (property === "update") return async <T extends object>(collection: string, id: string, data: T) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.update<T>(providerCollectionId(collection), id, data);
    };
    if (property === "remove") return async (collection: string, id: string) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.remove(providerCollectionId(collection), id);
    };
    return {
      get: async <T extends BaseRecord>(): Promise<T[]> => withReadFallback("get", property, [], async () => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.getAll<T>(providerCollectionId(property));
      }),
      getById: async <T extends BaseRecord>(id: string): Promise<T | null> => withReadFallback("getById", property, null, async () => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.getById<T>(providerCollectionId(property), id);
      }),
      create: async <T extends BaseRecord>(data: Partial<T>): Promise<T> => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.insert<Partial<T>>(providerCollectionId(property), data) as Promise<T>;
      },
      update: async <T extends object>(id: string, data: T): Promise<T & BaseRecord> => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.update<T>(providerCollectionId(property), id, data);
      },
      delete: async (id: string): Promise<void> => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.remove(providerCollectionId(property), id);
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
  hasAccess: (userRole: "public" | "user" | "admin" | null | undefined, requiredRole: "public" | "user" | "admin") => localJsonAuth.hasAccess(userRole, requiredRole),
  signIn: (email: string, password: string) => localJsonAuth.login(email, password),
  signUp: (name: string, email: string, password: string) => localJsonAuth.register(name, email, password),
  signOut: () => localJsonAuth.logout(),
};

export const services = { access: { hasAccess: (userRole: "public" | "user" | "admin" | null | undefined, requiredRole: "public" | "user" | "admin") => localJsonAuth.hasAccess(userRole, requiredRole) } };
export type AuthUser = NonNullable<Awaited<ReturnType<typeof auth.getCurrentUser>>>;
export type { BaseRecord, DbContract };