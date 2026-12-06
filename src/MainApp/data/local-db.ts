// ============================================================================
// MAINAPP LOCAL JSON DATABASE
// Location: src/MainApp/data/local-db.ts
// Purpose: Server-only JSON storage with a collection Proxy API.
// Runtime file: src/MainApp/data/local-db.json (created on first write/read).
// ============================================================================

import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DbAtomicChange, DbAtomicOperation } from "@/DB/db/db_contract";

export interface LocalRecord {
  id: string;
  created_at?: string;
  [key: string]: unknown;
}

type DatabaseFile = Record<string, LocalRecord[]>;
type CollectionApi<T extends LocalRecord = LocalRecord> = {
  get(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
  upsert(record: T): Promise<T>;
};

const FILE_PATH = path.join(process.cwd(), "src", "MainApp", "data", "local-db.json");
const SEED: DatabaseFile = {
  content: [
    {
      id: "welcome-to-content-library",
      title: "Welcome to Content Library",
      description: "Your library is ready. Save useful links, articles, videos, and notes here.",
      type: "article",
      url: "",
      categoryId: "getting-started",
      tags: ["welcome", "getting-started"],
      isPublished: true,
      createdBy: "system",
      created_at: "2026-01-01T00:00:00.000Z"
    }
  ],
  bookmarks: []
};

const globalDb = globalThis as typeof globalThis & {
  __mainAppJsonDbQueue?: Promise<void>;
};
let queue = globalDb.__mainAppJsonDbQueue ?? Promise.resolve();
globalDb.__mainAppJsonDbQueue = queue;

async function withLock<T>(operation: () => Promise<T>): Promise<T> {
  const previous = queue;
  let release!: () => void;
  queue = new Promise<void>((resolve) => { release = resolve; });
  globalDb.__mainAppJsonDbQueue = queue;
  await previous;
  try { return await operation(); } finally { release(); }
}

async function readDatabase(): Promise<DatabaseFile> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  try {
    const parsed: unknown = JSON.parse(await readFile(FILE_PATH, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("local-db.json must contain a JSON object of collection arrays.");
    }
    return parsed as DatabaseFile;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      if (error instanceof SyntaxError) throw new Error("local-db.json contains invalid JSON.");
      throw error;
    }
    await writeDatabase(SEED);
    return structuredClone(SEED);
  }
}

// Atomic file replacement lets readers take a complete old or new snapshot
// without waiting behind unrelated writes. Only first-time seeding needs a lock.
async function readDatabaseSnapshot(): Promise<DatabaseFile> {
  try {
    const parsed: unknown = JSON.parse(await readFile(FILE_PATH, "utf8"));

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("local-db.json must contain a JSON object of collection arrays.");
    }

    return parsed as DatabaseFile;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      if (error instanceof SyntaxError) {
        throw new Error("local-db.json contains invalid JSON.");
      }
      throw error;
    }

    return withLock(() => readDatabase());
  }
}

async function writeDatabase(data: DatabaseFile): Promise<void> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  const temp = `${FILE_PATH}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, JSON.stringify(data, null, 2), { encoding: "utf8", mode: 0o600, flag: "wx" });
    await rename(temp, FILE_PATH);
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    throw error;
  }
}

function collectionName(name: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(name)) throw new Error("Invalid database collection name.");
  return name;
}

function makeCollection<T extends LocalRecord>(name: string): CollectionApi<T> {
  const key = collectionName(name);
  return {
    async get() {
      const data = await readDatabaseSnapshot();
      const rows = data[key] ?? [];

      if (!Array.isArray(rows)) {
        throw new Error(`Collection "${key}" must be an array.`);
      }

      return structuredClone(rows) as T[];
    },
    async getById(id) {
      const rows = await this.get();
      return rows.find((row) => row.id === id) ?? null;
    },
    async create(input) {
      return withLock(async () => {
        const data = await readDatabase();
        const rows = data[key] ?? [];
        const now = new Date().toISOString();
        const row = { ...input, id: randomUUID(), created_at: now } as T;
        data[key] = [...rows, row];
        await writeDatabase(data);
        return structuredClone(row);
      });
    },
    async update(id, input) {
      return withLock(async () => {
        const data = await readDatabase();
        const rows = data[key] ?? [];
        const index = rows.findIndex((row) => row.id === id);
        if (index < 0) throw new Error(`Record "${id}" was not found in "${key}".`);
        const updated = { ...rows[index], ...input, id, created_at: rows[index].created_at } as T;
        data[key] = rows.map((row, i) => i === index ? updated : row);
        await writeDatabase(data);
        return structuredClone(updated);
      });
    },
    async upsert(record) {
      if (!record || typeof record.id !== "string" || !record.id.trim()) throw new Error("A migrated record must have a valid ID.");
      return withLock(async () => {
        const data = await readDatabase();
        const rows = data[key] ?? [];
        const index = rows.findIndex((row) => row.id === record.id);
        const next = index < 0
          ? [...rows, structuredClone(record)]
          : rows.map((row, i) => i === index ? structuredClone(record) : row);
        data[key] = next;
        await writeDatabase(data);
        return structuredClone(next.find(row => row.id === record.id)!) as T;
      });
    },
    async delete(id) {
      return withLock(async () => {
        const data = await readDatabase();
        data[key] = (data[key] ?? []).filter((row) => row.id !== id);
        await writeDatabase(data);
      });
    }
  };
}

// Keep checkout stock, order creation, and cart removal in one file write.
async function runAtomicOperations(
  operations: DbAtomicOperation[],
): Promise<DbAtomicChange[]> {
  if (!Array.isArray(operations) || operations.length === 0) {
    throw new Error("An atomic database update needs at least one operation.");
  }

  return withLock(async () => {
    const data = await readDatabase();
    const changes: DbAtomicChange[] = [];

    for (const operation of operations) {
      const key = collectionName(operation.collection);
      const rows = data[key] ?? [];

      if (operation.kind === "decrement") {
        if (
          !Number.isSafeInteger(operation.amount) ||
          operation.amount <= 0 ||
          !/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(operation.field)
        ) {
          throw new Error("The stock update contains an invalid amount or field.");
        }

        const index = rows.findIndex((row) => row.id === operation.id);
        if (index < 0) {
          throw new Error("A product changed before checkout. Refresh your bag.");
        }

        const before = rows[index];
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

        data[key] = rows.map((row, rowIndex) =>
          rowIndex === index ? after : row,
        );
        changes.push({ collection: key, before, after });
        continue;
      }

      if (operation.kind === "insert") {
        const record = operation.record;

        if (
          !record ||
          typeof record.id !== "string" ||
          !record.id.trim() ||
          rows.some((row) => row.id === record.id)
        ) {
          throw new Error("The new record has a missing or duplicate ID.");
        }

        const after = structuredClone(record) as LocalRecord;
        data[key] = [...rows, after];
        changes.push({ collection: key, before: null, after });
        continue;
      }

      const index = rows.findIndex((row) => row.id === operation.id);
      if (index >= 0) {
        const before = rows[index];
        data[key] = rows.filter((row) => row.id !== operation.id);
        changes.push({ collection: key, before, after: null });
      }
    }

    if (changes.length > 0) await writeDatabase(data);
    return changes;
  });
}

export type LocalDatabase = {
  getAll<T = LocalRecord>(collection: string): Promise<T[]>;
  getPage<T = LocalRecord>(collection: string, offset: number, limit: number): Promise<T[]>;
  getById<T = LocalRecord>(collection: string, id: string): Promise<T | null>;
  insert<T extends Partial<LocalRecord>>(collection: string, data: T): Promise<T & LocalRecord>;
  update<T extends object>(collection: string, id: string, data: T): Promise<T & LocalRecord>;
  remove(collection: string, id: string): Promise<void>;
  upsert<T extends LocalRecord>(collection: string, record: T): Promise<T>;
  runAtomic(operations: DbAtomicOperation[]): Promise<DbAtomicChange[]>;
};

// The Proxy creates a typed collection API on demand while keeping the older
// DbContract methods available to existing MainApp consumers and diagnostics.
export const localJsonDb = new Proxy({} as LocalDatabase, {
  get(_target, property: string | symbol) {
    if (typeof property !== "string") return undefined;
    if (property === "getAll") return <T = LocalRecord>(name: string) => makeCollection<LocalRecord>(name).get() as Promise<T[]>;
    // Local JSON is one file, so read the collection once and return the requested slice.
    if (property === "getPage") return async <T = LocalRecord>(name: string, offset: number, limit: number) => {
      const rows = await makeCollection<LocalRecord>(name).get();
      const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
      const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : rows.length || 1;
      return rows.slice(safeOffset, safeOffset + safeLimit) as T[];
    };
    if (property === "getById") return <T = LocalRecord>(name: string, id: string) => makeCollection<LocalRecord>(name).getById(id) as Promise<T | null>;
    if (property === "insert") return <T extends Partial<LocalRecord>>(name: string, input: T) => makeCollection<LocalRecord>(name).create(input) as Promise<T & LocalRecord>;
    if (property === "update") return <T extends object>(name: string, id: string, input: T) => makeCollection<LocalRecord>(name).update(id, input) as Promise<T & LocalRecord>;
    if (property === "remove") return (name: string, id: string) => makeCollection(name).delete(id);
    if (property === "upsert") return <T extends LocalRecord>(name: string, record: T) => makeCollection<T>(name).upsert(record);
    if (property === "runAtomic") return runAtomicOperations;
    return makeCollection(property);
  }
});


/**
 * Imports records without changing their IDs. Used only by trusted server-side
 * migrations when moving browser database collections into Local JSON.
 * Existing non-empty collections are never overwritten.
 */
export async function importRecordsIfCollectionEmpty(
  collection: string,
  records: Array<Record<string, unknown>>
): Promise<{ imported: number; skipped: boolean }> {
  const key = collectionName(collection);
  return withLock(async () => {
    const data = await readDatabase();
    const existing = data[key] ?? [];
    if (existing.length > 0) return { imported: 0, skipped: true };
    if (!Array.isArray(records)) throw new Error("Import records must be an array.");

    const seen = new Set<string>();
    const normalized: LocalRecord[] = records.map((record) => {
      if (!record || typeof record !== "object" || Array.isArray(record) ||
          typeof record.id !== "string" || !record.id.trim()) {
        throw new Error(`A record in "${key}" is missing a valid ID.`);
      }
      if (seen.has(record.id)) throw new Error(`Duplicate record ID found in "${key}".`);
      seen.add(record.id);
      return structuredClone(record) as LocalRecord;
    });

    data[key] = normalized;
    await writeDatabase(data);
    return { imported: normalized.length, skipped: false };
  });
}

export default localJsonDb;

export async function listLocalJsonCollections(): Promise<string[]> {
  const data = await readDatabaseSnapshot();

  return Object.entries(data)
    .filter(([, rows]) => Array.isArray(rows))
    .map(([name]) => name)
    .sort();
}

export async function getLocalJsonCollectionStats(): Promise<Array<{ name: string; count: number }>> {
  const data = await readDatabaseSnapshot();

  return Object.entries(data)
    .filter((entry): entry is [string, LocalRecord[]] => Array.isArray(entry[1]))
    .map(([name, rows]) => ({ name, count: rows.length }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
