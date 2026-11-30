// ============================================================================
// CLIENT DATABASE SWITCH
// Browser-safe provider selection with the same Zod rules as server writes.
// ============================================================================

import { DB_SWITCHES } from "@/DB/config/db_switches";
import type { BaseRecord, DbContract } from "./db_contract";
import { db_localstorage } from "./db_services/db_localstorage";
import { validateInsert, validateUpdate } from "@/DB/validation";

function getActiveClientDb(): DbContract {
  if (DB_SWITCHES.client.localstorage) return db_localstorage;
  throw new Error("No client database is enabled in src/DB/config/db_switches.ts.");
}

const rawDb = getActiveClientDb();

export const db: DbContract = {
  getAll: <T extends BaseRecord>(collection: string) => rawDb.getAll<T>(collection),
  getPage: rawDb.getPage
    ? <T extends BaseRecord>(collection: string, offset: number, limit: number) =>
        rawDb.getPage!(collection, offset, limit)
    : undefined,
  getById: <T extends BaseRecord>(collection: string, id: string) =>
    rawDb.getById<T>(collection, id),
  insert: <T extends object>(collection: string, data: T) =>
    rawDb.insert<T>(collection, validateInsert(collection, data) as T),
  update: async <T extends object>(collection: string, id: string, data: T) => {
    const existing = await rawDb.getById<BaseRecord & Record<string, unknown>>(collection, id);
    const valid = validateUpdate(collection, existing, data);
    return rawDb.update<T>(collection, id, valid as T);
  },
  remove: (collection: string, id: string) => rawDb.remove(collection, id),
};
