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
  if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name)) throw new Error("Invalid database collection name.");
  return name;
}

function makeCollection<T extends LocalRecord>(name: string): CollectionApi<T> {
  const key = collectionName(name);
  return {
    async get() {
      return withLock(async () => {
        const data = await readDatabase();
        const rows = data[key] ?? [];
        if (!Array.isArray(rows)) throw new Error(`Collection "${key}" must be an array.`);
        return structuredClone(rows) as T[];
      });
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
    async delete(id) {
      return withLock(async () => {
        const data = await readDatabase();
        data[key] = (data[key] ?? []).filter((row) => row.id !== id);
        await writeDatabase(data);
      });
    }
  };
}

export type LocalDatabase = {
  [collection: string]: CollectionApi;
  getAll<T extends LocalRecord>(collection: string): Promise<T[]>;
  getById<T extends LocalRecord>(collection: string, id: string): Promise<T | null>;
  insert<T extends Partial<LocalRecord>>(collection: string, data: T): Promise<T & LocalRecord>;
  update<T extends object>(collection: string, id: string, data: T): Promise<T & LocalRecord>;
  remove(collection: string, id: string): Promise<void>;
};

// The Proxy creates a typed collection API on demand while keeping the older
// DbContract methods available to existing MainApp consumers and diagnostics.
export const localJsonDb = new Proxy({} as LocalDatabase, {
  get(_target, property: string | symbol) {
    if (typeof property !== "string") return undefined;
    if (property === "getAll") return <T extends LocalRecord>(name: string) => makeCollection<T>(name).get();
    if (property === "getById") return <T extends LocalRecord>(name: string, id: string) => makeCollection<T>(name).getById(id);
    if (property === "insert") return <T extends Partial<LocalRecord>>(name: string, input: T) => makeCollection<LocalRecord>(name).create(input) as Promise<T & LocalRecord>;
    if (property === "update") return <T extends object>(name: string, id: string, input: T) => makeCollection<LocalRecord>(name).update(id, input) as Promise<T & LocalRecord>;
    if (property === "remove") return (name: string, id: string) => makeCollection(name).delete(id);
    return makeCollection(property);
  }
});

export default localJsonDb;
