// ============================================================================
// MAINAPP SERVER API
// Server-only facade. Provider selection is read from shared server settings
// for every operation, so an admin switch takes effect without a rebuild.
// ============================================================================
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

async function getActiveDatabase(provider: "local-json" | "appwrite"): Promise<DbContract> {
  return provider === "appwrite" ? db_appwrite : localJsonDb as unknown as DbContract;
}

function providerCollectionId(collection: string, provider: "local-json" | "appwrite"): string {
  if (provider !== "appwrite") return collection;
  const envName = `APPWRITE_${collection.replace(/[^a-zA-Z0-9]/g, "_").toUpperCase()}_TABLE_ID`;
  const configured = process.env[envName] ?? (collection === "content" ? process.env.APPWRITE_TABLE_ID : undefined);
  if (!configured) throw new Error(`Missing ${envName}${collection === "content" ? " (or APPWRITE_TABLE_ID)" : ""} for the Appwrite provider.`);
  return configured;
}

export const db = new Proxy({} as DbContract & Record<string, CollectionFacade>, {
  get(_target, property: string | symbol) {
    if (typeof property !== "string") return undefined;
    if (property === "getAll") return async <T extends BaseRecord>(collection: string) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.getAll<T>(providerCollectionId(collection, settings.database));
    };
    if (property === "getById") return async <T extends BaseRecord>(collection: string, id: string) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.getById<T>(providerCollectionId(collection, settings.database), id);
    };
    if (property === "insert") return async <T extends object>(collection: string, data: T) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.insert<T>(providerCollectionId(collection, settings.database), data);
    };
    if (property === "update") return async <T extends object>(collection: string, id: string, data: T) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.update<T>(providerCollectionId(collection, settings.database), id, data);
    };
    if (property === "remove") return async (collection: string, id: string) => {
      const settings = await providerSettings.get();
      const active = await getActiveDatabase(settings.database);
      return active.remove(providerCollectionId(collection, settings.database), id);
    };
    return {
      get: async <T extends BaseRecord>() => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.getAll<T>(providerCollectionId(property, settings.database));
      },
      getById: async <T extends BaseRecord>(id: string) => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.getById<T>(providerCollectionId(property, settings.database), id);
      },
      create: async <T extends BaseRecord>(data: Partial<T>) => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.insert<Partial<T>>(providerCollectionId(property, settings.database), data) as Promise<T>;
      },
      update: async <T extends object>(id: string, data: T) => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.update<T>(providerCollectionId(property, settings.database), id, data);
      },
      delete: async (id: string) => {
        const settings = await providerSettings.get();
        const active = await getActiveDatabase(settings.database);
        return active.remove(providerCollectionId(property, settings.database), id);
      },
    };
  },
});

export const auth = {
  getCurrentUser: () => localJsonAuth.getCurrentUser(),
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

export const services = {
  access: {
    hasAccess: (userRole: "public" | "user" | "admin" | null | undefined, requiredRole: "public" | "user" | "admin") =>
      localJsonAuth.hasAccess(userRole, requiredRole),
  },
};
export type AuthUser = NonNullable<Awaited<ReturnType<typeof auth.getCurrentUser>>>;
export type { BaseRecord, DbContract };
