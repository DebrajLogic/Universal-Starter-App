// ============================================================================
// APPWRITE TABLESDB ADAPTER
// Location: src/DB/db/db_services/db_appwrite.ts
// Purpose: Implements the shared DbContract using Appwrite TablesDB rows.
// Important: SERVER-ONLY. Mini-apps import the stable MainApp DB contract.
// ============================================================================

import "server-only";

import { Client, ID, Query, TablesDB } from "node-appwrite";
import type { BaseRecord, DbContract } from "../db_contract";

// ============================================================================
// 1. APPWRITE CLIENT CACHE
// Reuses one connection during development and Next.js hot reload.
// ============================================================================

interface AppwriteCache {
  client: Client;
  tablesDB: TablesDB;
}

declare global {
  // eslint-disable-next-line no-var
  var __appwriteDbCache: AppwriteCache | undefined;
}

// ============================================================================
// 2. CONNECTION SETUP
// Reads private environment variables. Never expose the API key to the browser.
// ============================================================================

function getConnection(): AppwriteCache {
  // Hot reload can keep an older cache shape alive after switching from
  // the Databases API to TablesDB. Reuse only a valid TablesDB cache.
  const cached = globalThis.__appwriteDbCache as AppwriteCache | undefined;
  if (cached?.tablesDB && typeof cached.tablesDB.createRow === "function") {
    return cached;
  }

  // Discard stale cache entries from the previous adapter implementation.
  globalThis.__appwriteDbCache = undefined;

  const endpoint = process.env.APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;

  if (!endpoint || !projectId || !apiKey) {
    throw new Error(
      "Missing Appwrite environment variables. Check APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY."
    );
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);

  const connection = { client, tablesDB: new TablesDB(client) };
  globalThis.__appwriteDbCache = connection;
  return connection;
}

// ============================================================================
// 3. DATABASE AND TABLE ID VALIDATION
// APPWRITE_DATABASE_ID is the TablesDB database ID.
// DbContract's collection argument maps to an Appwrite TABLE ID.
// ============================================================================

function getDatabaseId(): string {
  const databaseId = process.env.APPWRITE_DATABASE_ID;
  if (!databaseId) throw new Error("Missing APPWRITE_DATABASE_ID environment variable.");
  return validateAppwriteId(databaseId, "Database ID");
}

function validateTableId(tableId: string): string {
  return validateAppwriteId(tableId, "Table ID");
}

function validateAppwriteId(id: string, label: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)) {
    throw new Error(`Invalid Appwrite ${label}: ${id}`);
  }
  return id;
}

function validateRowId(rowId: string): string {
  return validateAppwriteId(rowId, "Row ID");
}

// ============================================================================
// 4. REQUEST HELPER
// Keeps provider calls on the server and passes Appwrite errors through.
// ============================================================================

async function execute<T>(operation: (tablesDB: TablesDB) => Promise<T>): Promise<T> {
  const { tablesDB } = getConnection();
  return operation(tablesDB);
}

// ============================================================================
// 5. ROW NORMALIZATION
// Mini-apps receive { id, created_at }, not Appwrite's system field names.
// ============================================================================

function normalizeRow<T extends BaseRecord>(row: unknown): T {
  if (typeof row !== "object" || row === null || Array.isArray(row)) {
    throw new Error("Invalid Appwrite row returned.");
  }

  const record = row as Record<string, unknown>;
  const nativeId = record.$id ?? record.id;
  if (typeof nativeId !== "string") {
    throw new Error("Appwrite row does not contain a valid ID.");
  }

  const normalized: Record<string, unknown> = { ...record };
  delete normalized.$id;
  delete normalized.$databaseId;
  delete normalized.$tableId;
  delete normalized.$permissions;
  delete normalized.$createdAt;
  delete normalized.$updatedAt;

  normalized.id = nativeId;
  normalized.created_at =
    typeof record.created_at === "string"
      ? record.created_at
      : typeof record.$createdAt === "string"
        ? record.$createdAt
        : undefined;

  return normalized as T;
}

// ============================================================================
// 6. PAYLOAD SANITIZATION
// Prevents mini-apps from overwriting IDs or Appwrite-managed metadata.
// ============================================================================

function sanitizePayload(data: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (
      key === "id" ||
      key === "_id" ||
      key === "$id" ||
      key === "created_at" ||
      key === "createdAt" ||
      key.startsWith("$") ||
      key.startsWith("_")
    ) continue;

    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,254}$/.test(key)) {
      throw new Error(`Invalid or unsafe Appwrite table column: ${key}`);
    }
    sanitized[key] = value;
  }

  return sanitized;
}

// ============================================================================
// 7. APPWRITE TABLESDB ADAPTER
// Implements the same DbContract used by every mini-app.
// ============================================================================

export const db_appwrite: DbContract = {
  // GET ALL ROWS — paginate so tables larger than one page are fully loaded.
  async getAll<T extends BaseRecord>(collection: string): Promise<T[]> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);

    return execute(async (tablesDB) => {
      const records: T[] = [];
      const pageSize = 100;
      let offset = 0;

      while (true) {
        const response = await tablesDB.listRows({
          databaseId,
          tableId,
          queries: [Query.limit(pageSize), Query.offset(offset)],
          total: false,
        });

        records.push(...response.rows.map((row) => normalizeRow<T>(row)));
        if (response.rows.length < pageSize) break;
        offset += pageSize;
      }

      return records;
    });
  },

  // GET BY ID — return null only when the requested row is not found.
  async getById<T extends BaseRecord>(collection: string, id: string): Promise<T | null> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const rowId = validateRowId(id);

    try {
      return await execute(async (tablesDB) => {
        const row = await tablesDB.getRow({ databaseId, tableId, rowId });
        return normalizeRow<T>(row);
      });
    } catch (error) {
      if ((error as { code?: number })?.code === 404) return null;
      throw error;
    }
  },

  // INSERT — Appwrite creates the row ID and system timestamps.
  async insert<T extends Partial<BaseRecord>>(
    collection: string,
    data: T
  ): Promise<T & BaseRecord> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const payload = sanitizePayload(data as Record<string, unknown>);

    return execute(async (tablesDB) => {
      const row = await tablesDB.createRow({
        databaseId,
        tableId,
        rowId: ID.unique(),
        data: payload,
      });
      return normalizeRow<T & BaseRecord>(row);
    });
  },

  // UPDATE — update only supplied columns; protect ID and created_at.
  async update<T extends object>(
    collection: string,
    id: string,
    data: T
  ): Promise<T & BaseRecord> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const rowId = validateRowId(id);
    const payload = sanitizePayload(data as Record<string, unknown>);

    return execute(async (tablesDB) => {
      const row = await tablesDB.updateRow({ databaseId, tableId, rowId, data: payload });
      return normalizeRow<T & BaseRecord>(row);
    });
  },

  // REMOVE — delete one row.
  async remove(collection: string, id: string): Promise<void> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const rowId = validateRowId(id);

    await execute(async (tablesDB) => {
      await tablesDB.deleteRow({ databaseId, tableId, rowId });
    });
  },
};

// ============================================================================
// 8. DEFAULT EXPORT
// ============================================================================

export default db_appwrite;
