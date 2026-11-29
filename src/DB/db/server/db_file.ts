import 'server-only';

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { BaseRecord, DbContract } from '../db_contract';

type StoredRecord = BaseRecord & Record<string, unknown>;

const COLLECTION_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/;
const ID_PATTERN = /^[^\u0000-\u001F\u007F]{1,200}$/;

// ============================================================================
// LOCAL FILE DATABASE
// This provider is for local development and single-server deployments.
// Use a managed database for serverless or multi-instance production hosting.
// ============================================================================

const DATA_DIRECTORY = path.resolve(
  process.cwd(),
  process.env.LOCAL_DB_DIRECTORY || '.local-data/database'
);

const globalForFileDb = globalThis as typeof globalThis & {
  __fileDbQueues?: Map<string, Promise<void>>;
};

const queues = globalForFileDb.__fileDbQueues ?? new Map<string, Promise<void>>();
globalForFileDb.__fileDbQueues = queues;

// ============================================================================
// VALIDATION AND FILE HELPERS
// ============================================================================

function validateCollection(collection: string): string {
  if (typeof collection !== 'string' || !COLLECTION_PATTERN.test(collection)) {
    throw new Error('Invalid database collection name.');
  }

  return collection;
}

function validateId(id: string): string {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    throw new Error('Invalid database record ID.');
  }

  return id;
}

function getCollectionPath(collection: string): string {
  return path.join(DATA_DIRECTORY, `${validateCollection(collection)}.json`);
}

// ============================================================================
// PAYLOAD SANITIZATION
// Keeps provider-managed fields under the adapter's control.
// ============================================================================

function sanitizePayload(data: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (
      key === 'id' ||
      key === '_id' ||
      key === '$id' ||
      key === 'created_at' ||
      key.startsWith('$') ||
      key.startsWith('_') ||
      !/^[a-zA-Z][a-zA-Z0-9_]{0,99}$/.test(key)
    ) {
      continue;
    }

    result[key] = value;
  }

  return result;
}

// ============================================================================
// RECORD NORMALIZATION
// ============================================================================

function normalizeRecord<T extends BaseRecord>(value: unknown): T {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The database file contains an invalid record.');
  }

  const record = value as Record<string, unknown>;
  const id = record.id ?? record._id ?? record.$id;

  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    throw new Error('The database file contains a record with an invalid ID.');
  }

  const { _id: _nativeId, $id: _providerId, ...rest } = record;
  return { ...rest, id } as T;
}

// ============================================================================
// READ AND WRITE COLLECTION FILES
// Writes use a temporary file and rename to reduce partial-write risk.
// ============================================================================

async function readRecords<T extends BaseRecord>(collection: string): Promise<T[]> {
  const filePath = getCollectionPath(collection);

  try {
    const raw = await readFile(filePath, 'utf8');
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      throw new Error(`Database collection "${collection}" must contain a JSON array.`);
    }

    return parsed.map((record) => normalizeRecord<T>(record));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }

    if (error instanceof SyntaxError) {
      throw new Error(`Database collection "${collection}" contains invalid JSON.`);
    }

    throw error;
  }
}

async function writeRecords(collection: string, records: BaseRecord[]): Promise<void> {
  const filePath = getCollectionPath(collection);
  await mkdir(DATA_DIRECTORY, { recursive: true });

  const temporaryPath = `${filePath}.${randomUUID()}.tmp`;

  try {
    await writeFile(temporaryPath, JSON.stringify(records, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx',
    });
    await rename(temporaryPath, filePath);
  } catch (error) {
    await unlink(temporaryPath).catch(() => undefined);
    throw error;
  }
}

// ============================================================================
// COLLECTION LOCK
// Prevents overlapping writes to the same collection in this server process.
// ============================================================================

async function withCollectionLock<T>(
  collection: string,
  operation: () => Promise<T>
): Promise<T> {
  const key = validateCollection(collection);
  const previous = queues.get(key) ?? Promise.resolve();

  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  queues.set(key, current);
  await previous;

  try {
    return await operation();
  } finally {
    release();
    if (queues.get(key) === current) {
      queues.delete(key);
    }
  }
}

// ============================================================================
// FILE DATABASE ADAPTER
// Implements the same DbContract as Appwrite.
// ============================================================================

export const db_file: DbContract = {
  async getAll<T extends BaseRecord>(collection: string): Promise<T[]> {
    return readRecords<T>(collection);
  },

  async getById<T extends BaseRecord>(collection: string, id: string): Promise<T | null> {
    const validId = validateId(id);
    const records = await readRecords<T>(collection);
    return records.find((record) => record.id === validId) ?? null;
  },

  async insert<T extends Partial<BaseRecord>>(
    collection: string,
    data: T
  ): Promise<T & BaseRecord> {
    return withCollectionLock(collection, async () => {
      const records = await readRecords<BaseRecord>(collection);
      const record = {
        ...sanitizePayload(data as Record<string, unknown>),
        id: randomUUID(),
        created_at: new Date().toISOString(),
      } as T & BaseRecord;

      records.push(record);
      await writeRecords(collection, records);
      return record;
    });
  },

  async update<T extends object>(
    collection: string,
    id: string,
    data: T
  ): Promise<T & BaseRecord> {
    const validId = validateId(id);

    return withCollectionLock(collection, async () => {
      const records = await readRecords<BaseRecord>(collection);
      const index = records.findIndex((record) => record.id === validId);

      if (index === -1) {
        throw new Error(`Database update failed: record "${validId}" was not found.`);
      }

      const existing = records[index];
      const updated = {
        ...existing,
        ...sanitizePayload(data as Record<string, unknown>),
        id: existing.id,
        created_at: existing.created_at,
      } as BaseRecord;

      records[index] = updated;
      await writeRecords(collection, records);
      return updated as T & BaseRecord;
    });
  },

  async remove(collection: string, id: string): Promise<void> {
    const validId = validateId(id);

    await withCollectionLock(collection, async () => {
      const records = await readRecords<BaseRecord>(collection);
      const filtered = records.filter((record) => record.id !== validId);

      if (filtered.length !== records.length) {
        await writeRecords(collection, filtered);
      }
    });
  },
};

export default db_file;
