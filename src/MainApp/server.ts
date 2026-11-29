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
import { notifications } from "@/shared/notifications";

const legacyDb: DbContract = MAINAPP_PROVIDERS.database === "appwrite" ? db_appwrite : localJsonDb;

function createCollectionFacade(collection: string) {
  return {
    get: <T extends BaseRecord>() => legacyDb.getAll<T>(collection),
    getById: <T extends BaseRecord>(id: string) => legacyDb.getById<T>(collection, id),
    create: <T extends Partial<BaseRecord>>(data: T) => legacyDb.insert<T>(collection, data),
    update: <T extends object>(id: string, data: T) => legacyDb.update<T>(collection, id, data),
    delete: (id: string) => legacyDb.remove(collection, id),
  };
}

// Supports db.content.get() and the legacy DbContract methods.
export const db = new Proxy(legacyDb as DbContract & Record<string, unknown>, {
  get(target, property: string | symbol) {
    if (typeof property !== "string") return Reflect.get(target, property);
    if (["getAll", "getById", "insert", "update", "remove"].includes(property)) {
      return Reflect.get(target, property);
    }
    return createCollectionFacade(property);
  },
});

export const auth = {
  getCurrentUser: () => localJsonAuth.getCurrentUser(),
  login: (email: string, password: string) => localJsonAuth.login(email, password),
  register: (name: string, email: string, password: string) => localJsonAuth.register(name, email, password),
  logout: () => localJsonAuth.logout(),
  hasAccess: (userRole: "public" | "user" | "admin" | null | undefined, requiredRole: "public" | "user" | "admin") =>
    localJsonAuth.hasAccess(userRole, requiredRole),
  signIn: (email: string, password: string) => localJsonAuth.login(email, password),
  signUp: (name: string, email: string, password: string) => localJsonAuth.register(name, email, password),
  signOut: () => localJsonAuth.logout(),
};

export const services = { notifications };
export type AuthUser = NonNullable<Awaited<ReturnType<typeof auth.getCurrentUser>>>;
export type { BaseRecord, DbContract };
