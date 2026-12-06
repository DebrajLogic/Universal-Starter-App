// ============================================================================
// APPWRITE TABLESDB ADAPTER
// Location: src/DB/db/db_services/db_appwrite.ts
// Purpose: Schemaless JSON document storage on top of Appwrite TablesDB.
// Important: SERVER-ONLY. Mini-apps import the stable MainApp DB contract.
// ============================================================================

import "server-only";

import { Client, ID, Query, TablesDB } from "node-appwrite";
import type {
  BaseRecord,
  DbAtomicChange,
  DbAtomicOperation,
  DbContract,
} from "../db_contract";

// ============================================================================
// 1. APPWRITE CLIENT CACHE
// ============================================================================

interface AppwriteCache {
  client: Client;
  tablesDB: TablesDB;
}

declare global {
  // eslint-disable-next-line no-var
  var __appwriteDbCache: AppwriteCache | undefined;
}

function getConnection(): AppwriteCache {
  const cached = globalThis.__appwriteDbCache as AppwriteCache | undefined;
  if (cached?.tablesDB && typeof cached.tablesDB.createRow === "function") {
    return cached;
  }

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
// 2. DATABASE AND ID VALIDATION
// ============================================================================

function getDatabaseId(): string {
  const databaseId = process.env.APPWRITE_DATABASE_ID;
  if (!databaseId) throw new Error("Missing APPWRITE_DATABASE_ID environment variable.");
  return validateAppwriteId(databaseId, "Database ID");
}

function validateAppwriteId(id: string, label: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)) {
    throw new Error(`Invalid Appwrite ${label}: ${id}`);
  }
  return id;
}

function validateTableId(tableId: string): string {
  return validateAppwriteId(tableId, "Table ID");
}

function validateRowId(rowId: string): string {
  return validateAppwriteId(rowId, "Row ID");
}

// ============================================================================
// 3. APPWRITE ERROR HELPERS
// ============================================================================

type AppwriteErrorLike = {
  code?: number;
  type?: string;
  message?: string;
};

function errorCode(error: unknown): number | undefined {
  return (error as AppwriteErrorLike | null)?.code;
}

function isNotFound(error: unknown): boolean {
  return errorCode(error) === 404;
}

function isConflict(error: unknown): boolean {
  return errorCode(error) === 409;
}

function isMissingTable(error: unknown): boolean {
  if (!isNotFound(error)) return false;
  const type = (error as AppwriteErrorLike)?.type ?? "";
  const message = (error as AppwriteErrorLike)?.message ?? "";
  return (
    type.includes("table_not_found") ||
    type.includes("collection_not_found") ||
    /table.*not found|collection.*not found/i.test(message)
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================================
// 4. AUTOMATIC TABLE + PAYLOAD COLUMN SETUP
// A mediumtext column supports payloads larger than Appwrite's 16 KB string
// column limit. It can hold up to about 4 MB, so a 1 MB JSON document fits.
// ============================================================================

async function createPayloadColumn(
  databaseId: string,
  tableId: string
): Promise<void> {
  const endpoint = process.env.APPWRITE_ENDPOINT?.replace(/\/$/, "");
  const projectId = process.env.APPWRITE_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;

  if (!endpoint || !projectId || !apiKey) {
    throw new Error("Appwrite connection settings are incomplete.");
  }

  const response = await fetch(
    `${endpoint}/tablesdb/${encodeURIComponent(databaseId)}/tables/${encodeURIComponent(tableId)}/columns/mediumtext`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Appwrite-Project": projectId,
        "X-Appwrite-Key": apiKey,
      },
      body: JSON.stringify({ key: "payload", required: false }),
      cache: "no-store",
    }
  );

  if (!response.ok && response.status !== 409) {
    const body = await response.text();
    throw new Error(
      `Appwrite could not create the payload column (HTTP ${response.status}): ${body}`
    );
  }
}

async function ensureTableUncached(databaseId: string, tableId: string): Promise<void> {
  const { tablesDB } = getConnection();

  let tableExists = false;
  try {
    await tablesDB.getTable({ databaseId, tableId });
    tableExists = true;
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }

  if (!tableExists) {
    try {
      await tablesDB.createTable({ databaseId, tableId, name: tableId });
    } catch (error) {
      // Another request may have created this table at the same time.
      if (!isConflict(error)) throw error;
    }
  }

  // A Table object does not expose the same lifecycle status field as a
  // Column object. Confirm readiness by successfully retrieving the table.
  // A newly created table can briefly return 404 while provisioning finishes.
  let tableReady = false;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      await tablesDB.getTable({ databaseId, tableId });
      tableReady = true;
      break;
    } catch (error) {
      if (!isNotFound(error)) throw error;
    }
    await wait(300);
  }
  if (!tableReady) {
    throw new Error(
      `Appwrite table "${tableId}" was created but could not be retrieved yet. Check the database ID and API key permissions.`
    );
  }

  // Existing tables are upgraded too. Avoid sending a create request when the
  // payload column is already present.
  let payloadColumnExists = false;
  try {
    await tablesDB.getColumn({ databaseId, tableId, key: "payload" });
    payloadColumnExists = true;
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }
  if (!payloadColumnExists) {
    await createPayloadColumn(databaseId, tableId);
  }

  // Appwrite creates columns asynchronously. Wait until it can be used.
  const maxAttempts = 20;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const column = await tablesDB.getColumn({
        databaseId,
        tableId,
        key: "payload",
      });
      if (column.status === "available") return;
      if (column.status === "failed") {
        throw new Error(`Appwrite failed to create the payload column for table "${tableId}".`);
      }
    } catch (error) {
      if (isNotFound(error)) {
        await wait(300);
        continue;
      }
      throw error;
    }
    await wait(300);
  }

  throw new Error(
    `Appwrite payload column for table "${tableId}" did not become available in time.`
  );
}

// Table setup is a one-time task per warm server process. Cache the in-flight
// promise too, so parallel page requests do not all run the same Appwrite checks.
const tableSetupCache = new Map<string, Promise<void>>();

async function ensureTable(databaseId: string, tableId: string): Promise<void> {
  const key = databaseId + ":" + tableId;
  const cached = tableSetupCache.get(key);
  if (cached) return cached;

  const setup = ensureTableUncached(databaseId, tableId).catch((error) => {
    tableSetupCache.delete(key);
    throw error;
  });
  tableSetupCache.set(key, setup);
  return setup;
}

async function executeWithTable<T>(
  databaseId: string,
  tableId: string,
  operation: (tablesDB: TablesDB) => Promise<T>,
  missingTableResult?: T
): Promise<T> {
  const { tablesDB } = getConnection();

  try {
    await ensureTable(databaseId, tableId);
    return await operation(tablesDB);
  } catch (error) {
    if (!isMissingTable(error)) throw error;

    // A table may have been removed after its successful setup was cached.
    tableSetupCache.delete(databaseId + ":" + tableId);
    await ensureTable(databaseId, tableId);

    try {
      return await operation(tablesDB);
    } catch (retryError) {
      if (isMissingTable(retryError) && missingTableResult !== undefined) {
        return missingTableResult;
      }
      throw retryError;
    }
  }
}

// ============================================================================
// 5. JSON DOCUMENT SERIALIZATION + LEGACY ROW SUPPORT
// ============================================================================

function sanitizePayload(data: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (
      key === "id" ||
      key === "_id" ||
      key === "payload" ||
      key === "$id" ||
      key === "created_at" ||
      key === "createdAt" ||
      key === "updatedAt" ||
      key.startsWith("$") ||
      key.startsWith("_")
    ) {
      continue;
    }
    sanitized[key] = value;
  }
  return sanitized;
}

function parsePayload(row: Record<string, unknown>): Record<string, unknown> {
  // Keep custom top-level columns too. Older Appwrite tables may require
  // fields such as slug even though the full document lives in payload.
  const legacy: Record<string, unknown> = { ...row };
  for (const key of [
    "$id",
    "$databaseId",
    "$tableId",
    "$permissions",
    "$createdAt",
    "$updatedAt",
    "$sequence",
    "id",
    "created_at",
    "payload",
  ]) {
    delete legacy[key];
  }

  if (typeof row.payload === "string") {
    try {
      const parsed: unknown = JSON.parse(row.payload);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        return { ...legacy, ...(parsed as Record<string, unknown>) };
      }
    } catch {
      // Keep legacy top-level fields when an old payload cannot be parsed.
    }
  }

  return legacy;
}

function normalizeRow<T extends BaseRecord>(value: unknown): T {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Invalid Appwrite row returned.");
  }

  const row = value as Record<string, unknown>;
  const id = row.$id ?? row.id;
  if (typeof id !== "string") {
    throw new Error("Appwrite row does not contain a valid ID.");
  }

  const payload = parsePayload(row);
  const metadataCreatedAt =
    typeof row.$createdAt === "string"
      ? row.$createdAt
      : typeof row.created_at === "string"
        ? row.created_at
        : undefined;
  const createdAt = typeof payload.created_at === "string" ? payload.created_at : metadataCreatedAt;
  const updatedAt =
    typeof row.$updatedAt === "string" ? row.$updatedAt : undefined;

  const normalized: Record<string, unknown> = {
    ...payload,
    id,
    created_at: createdAt,
  };
  if (!Object.prototype.hasOwnProperty.call(payload, "createdAt") && createdAt) normalized.createdAt = createdAt;
  if (!Object.prototype.hasOwnProperty.call(payload, "updatedAt") && updatedAt) normalized.updatedAt = updatedAt;
  return normalized as T;
}

const requiredColumnCache = new Map<string, Promise<string[]>>();

async function getRequiredColumns(databaseId: string, tableId: string): Promise<string[]> {
  const cacheKey = databaseId + ":" + tableId;
  const cached = requiredColumnCache.get(cacheKey);
  if (cached) return cached;

  const request = (async () => {
    const { tablesDB } = getConnection();
    const result = await tablesDB.listColumns({
      databaseId,
      tableId,
      queries: [Query.limit(100)],
      total: false,
    });
    return result.columns
      .filter((column) => column.required === true && typeof column.key === "string")
      .map((column) => column.key!)
      .filter((key) => key !== "payload");
  })().catch((error) => {
    requiredColumnCache.delete(cacheKey);
    throw error;
  });

  requiredColumnCache.set(cacheKey, request);
  return request;
}

async function toAppwriteRowData(
  databaseId: string,
  tableId: string,
  record: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const payload = sanitizePayload(record);
  const data: Record<string, unknown> = {
    payload: JSON.stringify(payload),
  };

  for (const key of await getRequiredColumns(databaseId, tableId)) {
    const value = record[key] ?? payload[key];
    if (value === undefined || value === null) {
      throw new Error(
        'Appwrite table "' + tableId + '" requires field "' + key +
        '", but record "' + String(record.id ?? "new") + '" does not contain it. ' +
        "Add the field to the source record or make the Appwrite column optional."
      );
    }
    data[key] = value;
  }

  return data;
}

// ============================================================================
// 6. APPWRITE TABLESDB ADAPTER
// ============================================================================

// Run stock, order, and cart changes in one Appwrite transaction.
async function runAtomicAppwriteOperations(
  operations: DbAtomicOperation[],
): Promise<DbAtomicChange[]> {
  // Free Appwrite plans allow up to 100 staged operations per transaction.
  if (operations.length > 100) {
    throw new Error(
      "This checkout has too many separate changes for one Appwrite transaction. Reduce the number of cart lines and try again.",
    );
  }

  if (!Array.isArray(operations) || operations.length === 0) {
    throw new Error("An atomic database update needs at least one operation.");
  }

  const databaseId = getDatabaseId();
  const tableIds = Array.from(
    new Set(operations.map((operation) => validateTableId(operation.collection))),
  );

  // Finish table setup before opening the short-lived transaction.
  await Promise.all(
    tableIds.map((tableId) => ensureTable(databaseId, tableId)),
  );

  const { tablesDB } = getConnection();
  const transaction = await tablesDB.createTransaction();
  const transactionId = transaction.$id;
  const changes: DbAtomicChange[] = [];

  try {
    for (const operation of operations) {
      const tableId = validateTableId(operation.collection);

      if (operation.kind === "decrement") {
        if (
          !Number.isSafeInteger(operation.amount) ||
          operation.amount <= 0 ||
          !/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(operation.field)
        ) {
          throw new Error("The stock update contains an invalid amount or field.");
        }

        const rowId = validateRowId(operation.id);
        const row = await tablesDB.getRow({
          databaseId,
          tableId,
          rowId,
          transactionId,
        });
        const before = normalizeRow<BaseRecord & Record<string, unknown>>(row);
        const current = before[operation.field];
        const minimum = operation.minimum ?? 0;

        if (
          typeof current !== "number" ||
          !Number.isFinite(current) ||
          !Number.isSafeInteger(minimum) ||
          current - operation.amount < minimum
        ) {
          throw new Error("A product no longer has enough stock.");
        }

        const after = {
          ...before,
          [operation.field]: current - operation.amount,
        };
        const data = await toAppwriteRowData(
          databaseId,
          tableId,
          after,
        );

        await tablesDB.updateRow({
          databaseId,
          tableId,
          rowId,
          data,
          transactionId,
        });
        changes.push({ collection: tableId, before, after });
        continue;
      }

      if (operation.kind === "insert") {
        const record = operation.record;
        const rowId = validateRowId(record.id);
        const data = await toAppwriteRowData(
          databaseId,
          tableId,
          record as unknown as Record<string, unknown>,
        );
        const row = await tablesDB.createRow({
          databaseId,
          tableId,
          rowId,
          data,
          transactionId,
        });
        changes.push({
          collection: tableId,
          before: null,
          after: normalizeRow<BaseRecord>(row),
        });
        continue;
      }

      const rowId = validateRowId(operation.id);
      const row = await tablesDB.getRow({
        databaseId,
        tableId,
        rowId,
        transactionId,
      });
      const before = normalizeRow<BaseRecord>(row);

      await tablesDB.deleteRow({
        databaseId,
        tableId,
        rowId,
        transactionId,
      });
      changes.push({ collection: tableId, before, after: null });
    }

    await tablesDB.updateTransaction({
      transactionId,
      commit: true,
    });

    return changes;
  } catch (error) {
    await tablesDB.updateTransaction({
      transactionId,
      rollback: true,
    }).catch((rollbackError: unknown) => {
      console.error("[Appwrite] Could not roll back checkout transaction.", rollbackError);
    });
    throw error;
  }
}

export const db_appwrite: DbContract = {
  runAtomic: runAtomicAppwriteOperations,
  async upsert<T extends BaseRecord>(collection: string, record: T): Promise<T> {
    await upsertAppwriteRecord(collection, record);
    return record;
  },
  async getPage<T extends BaseRecord>(collection: string, offset: number, limit: number): Promise<T[]> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const safeOffset = Math.max(0, Math.floor(offset));
    const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));

    // Appwrite returns one page at a time, so large scans never hold a full
    // table in memory just to calculate its size.
    return executeWithTable(databaseId, tableId, async (tablesDB) => {
      const response = await tablesDB.listRows({
        databaseId,
        tableId,
        queries: [Query.limit(safeLimit), Query.offset(safeOffset)],
        total: false,
      });
      return response.rows.map((row) => normalizeRow<T>(row));
    }, []);
  },

  async getAll<T extends BaseRecord>(collection: string): Promise<T[]> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);

    return executeWithTable(
      databaseId,
      tableId,
      async (tablesDB) => {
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
      },
      []
    );
  },

  async getById<T extends BaseRecord>(collection: string, id: string): Promise<T | null> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const rowId = validateRowId(id);

    try {
      return await executeWithTable(databaseId, tableId, async (tablesDB) => {
        const row = await tablesDB.getRow({ databaseId, tableId, rowId });
        return normalizeRow<T>(row);
      });
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  },

  async insert<T extends object>(
    collection: string,
    data: T
  ): Promise<T & BaseRecord> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    return executeWithTable(databaseId, tableId, async (tablesDB) => {
      const stored = await toAppwriteRowData(databaseId, tableId, data as Record<string, unknown>);
      const row = await tablesDB.createRow({
        databaseId,
        tableId,
        rowId: ID.unique(),
        data: stored,
      });
      return normalizeRow<T & BaseRecord>(row);
    });
  },

  async update<T extends object>(
    collection: string,
    id: string,
    data: T
  ): Promise<T & BaseRecord> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const rowId = validateRowId(id);

    return executeWithTable(databaseId, tableId, async (tablesDB) => {
      const existing = await tablesDB.getRow({ databaseId, tableId, rowId });
      const existingRow = existing as unknown as Record<string, unknown>;
      const merged = {
        ...existingRow,
        ...parsePayload(existingRow),
        ...sanitizePayload(data as Record<string, unknown>),
      };

      const stored = await toAppwriteRowData(databaseId, tableId, merged);
      const row = await tablesDB.updateRow({
        databaseId,
        tableId,
        rowId,
        data: stored,
      });
      return normalizeRow<T & BaseRecord>(row);
    });
  },

  async remove(collection: string, id: string): Promise<void> {
    const databaseId = getDatabaseId();
    const tableId = validateTableId(collection);
    const rowId = validateRowId(id);

    await executeWithTable(databaseId, tableId, async (tablesDB) => {
      await tablesDB.deleteRow({ databaseId, tableId, rowId });
    });
  },
};

export default db_appwrite;

export function canStoreAppwriteRecordId(id: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id);
}

export async function upsertAppwriteRecord(collection: string, record: BaseRecord): Promise<void> {
  if (!canStoreAppwriteRecordId(record.id)) {
    throw new Error(`Record ID "${record.id}" is not valid for Appwrite (1–36 letters, numbers, dots, hyphens or underscores).`);
  }
  const databaseId = getDatabaseId();
  const tableId = validateTableId(collection);
  const rowId = validateRowId(record.id);
  await executeWithTable(databaseId, tableId, async (tablesDB) => {
    const data = await toAppwriteRowData(databaseId, tableId, record as unknown as Record<string, unknown>);
    try {
      await tablesDB.createRow({ databaseId, tableId, rowId, data });
    } catch (error) {
      if (!isConflict(error)) throw error;
      await tablesDB.updateRow({ databaseId, tableId, rowId, data });
    }
  });
}

export async function listAppwriteCollections(): Promise<string[]> {
  const databaseId = getDatabaseId();
  const { tablesDB } = getConnection();
  const names: string[] = [];
  let offset = 0;
  const pageSize = 100;
  while (true) {
    const result = await tablesDB.listTables({
      databaseId,
      queries: [Query.limit(pageSize), Query.offset(offset)],
      total: false,
    });
    names.push(...result.tables.map((table) => table.$id));
    if (result.tables.length < pageSize) break;
    offset += pageSize;
  }
  return names.sort();
}

export async function countAppwriteRecords(collection: string): Promise<number> {
  const databaseId = getDatabaseId();
  const tableId = validateTableId(collection);
  const { tablesDB } = getConnection();
  const response = await tablesDB.listRows({
    databaseId,
    tableId,
    queries: [Query.limit(1)],
    total: true,
  });
  return response.total;
}
