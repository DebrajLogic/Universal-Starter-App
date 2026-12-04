import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  StorageContract,
  StoredFileContent,
  StoredFileMetadata,
  StoreFileInput,
} from "./storage.contract";

// ============================================================================
// LOCAL JSON FILE STORAGE
// Stores each upload in its own JSON file so one large upload never forces
// MainApp to rewrite a single growing file. Use managed object storage later
// for large files, serverless hosting, or multiple app servers.
// ============================================================================

export const MAX_STORAGE_FILE_BYTES = 20 * 1024 * 1024;

type StoredFileRecord = StoredFileMetadata & {
  encoding: "base64";
  data: string;
};

const DATA_DIRECTORY = path.resolve(
  process.cwd(),
  process.env.LOCAL_FILE_STORAGE_DIRECTORY || ".local-data/files",
);

const globalForStorage = globalThis as typeof globalThis & {
  __mainAppFileStorageQueues?: Map<string, Promise<void>>;
};

const queues = globalForStorage.__mainAppFileStorageQueues ?? new Map<string, Promise<void>>();
globalForStorage.__mainAppFileStorageQueues = queues;

// ============================================================================
// VALIDATION
// Reject unsafe paths before they can reach the local file system.
// ============================================================================

function validateScope(scope: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(scope)) {
    throw new Error("The file storage scope is not valid.");
  }

  return scope;
}

function validateOwnerId(ownerId: string): string {
  if (typeof ownerId !== "string" || !ownerId.trim() || ownerId.length > 200) {
    throw new Error("A valid file owner is required.");
  }

  return ownerId;
}

function validateFileId(fileId: string): string {
  if (
    typeof fileId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(fileId)
  ) {
    throw new Error("The file ID is not valid.");
  }

  return fileId;
}

function normalizeFileName(fileName: string): string {
  const cleanName = path.basename(fileName.replace(/\\/g, "/")).trim();

  if (!cleanName || cleanName.length > 255 || /[\u0000-\u001f\u007f]/.test(cleanName)) {
    throw new Error("Choose a file with a valid name.");
  }

  return cleanName;
}

function normalizeMimeType(value: string): string {
  const candidate = value.trim().slice(0, 160).toLowerCase();
  return new RegExp('^[a-z0-9][a-z0-9.+_-]*/[a-z0-9][a-z0-9.+_-]*$').test(candidate)
    ? candidate
    : "application/octet-stream";
}

function getFilePath(scope: string, fileId: string): string {
  return path.join(
    DATA_DIRECTORY,
    validateScope(scope),
    validateFileId(fileId) + ".json",
  );
}

// ============================================================================
// SAFE FILE WRITES
// A temporary file and rename keep an interrupted upload from leaving broken
// JSON behind. The lock stops two writes for the same file from colliding.
// ============================================================================

async function withFileLock<T>(
  filePath: string,
  operation: () => Promise<T>,
): Promise<T> {
  const previous = queues.get(filePath) ?? Promise.resolve();

  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });

  queues.set(filePath, current);
  await previous;

  try {
    return await operation();
  } finally {
    release();

    if (queues.get(filePath) === current) {
      queues.delete(filePath);
    }
  }
}

async function readRecord(filePath: string): Promise<StoredFileRecord | null> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("The stored file record is not valid JSON.");
    }

    const record = parsed as Partial<StoredFileRecord>;
    if (
      typeof record.id !== "string" ||
      typeof record.scope !== "string" ||
      typeof record.ownerId !== "string" ||
      typeof record.fileName !== "string" ||
      typeof record.mimeType !== "string" ||
      typeof record.sizeBytes !== "number" ||
      record.encoding !== "base64" ||
      typeof record.data !== "string" ||
      typeof record.createdAt !== "string"
    ) {
      throw new Error("The stored file record is missing required details.");
    }

    return record as StoredFileRecord;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    if (error instanceof SyntaxError) {
      throw new Error("A stored file record contains invalid JSON.");
    }
    throw error;
  }
}

async function writeRecord(
  filePath: string,
  record: StoredFileRecord,
): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = filePath + "." + randomUUID() + ".tmp";

  try {
    await writeFile(temporaryPath, JSON.stringify(record), {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
    await rename(temporaryPath, filePath);
  } catch (error) {
    await unlink(temporaryPath).catch(() => undefined);
    throw error;
  }
}

function toMetadata(record: StoredFileRecord): StoredFileMetadata {
  return {
    id: record.id,
    scope: record.scope,
    ownerId: record.ownerId,
    fileName: record.fileName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
  };
}
// ============================================================================
// STORAGE SERVICE
// Mini-apps save original bytes here and receive a safe file ID to keep in
// their own database records. The provider never decides how a file is used.
// ============================================================================

export const localJsonStorage: StorageContract = {
  async put(input: StoreFileInput): Promise<StoredFileMetadata> {
    const scope = validateScope(input.scope);
    const ownerId = validateOwnerId(input.ownerId);
    const fileName = normalizeFileName(input.fileName);

    if (!(input.bytes instanceof Uint8Array)) {
      throw new Error("The uploaded file data is not valid.");
    }

    if (input.bytes.byteLength > MAX_STORAGE_FILE_BYTES) {
      throw new Error("Files must be 20 MB or smaller with Local JSON storage.");
    }

    const id = randomUUID();
    const filePath = getFilePath(scope, id);
    const record: StoredFileRecord = {
      id,
      scope,
      ownerId,
      fileName,
      mimeType: normalizeMimeType(input.mimeType),
      sizeBytes: input.bytes.byteLength,
      createdAt: new Date().toISOString(),
      encoding: "base64",
      data: Buffer.from(input.bytes).toString("base64"),
    };

    await withFileLock(filePath, () => writeRecord(filePath, record));
    return toMetadata(record);
  },

  async getMetadata(
    scope: string,
    ownerId: string,
    fileId: string,
  ): Promise<StoredFileMetadata | null> {
    const safeScope = validateScope(scope);
    const safeOwnerId = validateOwnerId(ownerId);
    const filePath = getFilePath(safeScope, fileId);

    return withFileLock(filePath, async () => {
      const record = await readRecord(filePath);
      if (!record) return null;
      if (record.id !== fileId) throw new Error("The stored file ID does not match its location.");
      if (record.scope !== safeScope || record.ownerId !== safeOwnerId) {
        throw new Error("You do not have access to this file.");
      }
      return toMetadata(record);
    });
  },

  async get(
    scope: string,
    ownerId: string,
    fileId: string,
  ): Promise<StoredFileContent | null> {
    const safeScope = validateScope(scope);
    const safeOwnerId = validateOwnerId(ownerId);
    const filePath = getFilePath(safeScope, fileId);

    return withFileLock(filePath, async () => {
      const record = await readRecord(filePath);
      if (!record) return null;

      if (record.id !== fileId) throw new Error("The stored file ID does not match its location.");
      if (record.scope !== safeScope || record.ownerId !== safeOwnerId) {
        throw new Error("You do not have access to this file.");
      }

      const bytes = Buffer.from(record.data, "base64");
      if (bytes.byteLength !== record.sizeBytes) {
        throw new Error("The stored file data is incomplete.");
      }

      return { ...toMetadata(record), bytes };
    });
  },

  async delete(
    scope: string,
    ownerId: string,
    fileId: string,
  ): Promise<void> {
    const safeScope = validateScope(scope);
    const safeOwnerId = validateOwnerId(ownerId);
    const filePath = getFilePath(safeScope, fileId);

    await withFileLock(filePath, async () => {
      const record = await readRecord(filePath);
      if (!record) return;
      if (record.id !== fileId) throw new Error("The stored file ID does not match its location.");

      if (record.scope !== safeScope || record.ownerId !== safeOwnerId) {
        throw new Error("You do not have access to this file.");
      }

      await unlink(filePath);
    });
  },
};
