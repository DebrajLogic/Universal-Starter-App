// ============================================================================
// MAINAPP SERVER API
// Location: src/MainApp/server.ts
// Purpose: Server-only entry point for JSON/Appwrite providers, auth and services.
// Import from Server Components, queries, and Server Actions only.
// ============================================================================

import "server-only";
import { MAINAPP_PROVIDERS } from "./config/providers";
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

const legacyDb: DbContract = MAINAPP_PROVIDERS.database === "appwrite" ? db_appwrite : localJsonDb as unknown as DbContract;

function providerCollectionId(collection: string): string {
  if (MAINAPP_PROVIDERS.database !== "appwrite") return collection;
  const envName = `APPWRITE_${collection.replace(/[^a-zA-Z0-9]/g, "_").toUpperCase()}_TABLE_ID`;
  const configured = process.env[envName] ?? (collection === "content" ? process.env.APPWRITE_TABLE_ID : undefined);
  if (!configured) throw new Error(`Missing ${envName}${collection === "content" ? " (or APPWRITE_TABLE_ID)" : ""} for the Appwrite provider.`);
  return configured;
}

// Proxy supports db.content.get() and the legacy DbContract methods.
export const db = new Proxy(legacyDb as DbContract & Record<string, CollectionFacade>, {
  get(target, property: string | symbol) {
    if (typeof property !== "string") return Reflect.get(target, property);
    if (["getAll", "getById", "insert", "update", "remove"].includes(property)) return Reflect.get(target, property);
    return {
      get: <T extends BaseRecord>() => legacyDb.getAll<T>(providerCollectionId(property)),
      getById: <T extends BaseRecord>(id: string) => legacyDb.getById<T>(providerCollectionId(property), id),
      create: <T extends BaseRecord>(data: Partial<T>) => legacyDb.insert<Partial<T>>(providerCollectionId(property), data) as Promise<T>,
      update: <T extends object>(id: string, data: T) => legacyDb.update<T>(providerCollectionId(property), id, data),
      delete: (id: string) => legacyDb.remove(providerCollectionId(property), id),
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
  hasAccess: (userRole: "public" | "user" | "admin" | null | undefined, requiredRole: "public" | "user" | "admin") =>
    localJsonAuth.hasAccess(userRole, requiredRole),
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
