import "server-only";

import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";

export type UsageProvider = "local-json" | "appwrite" | "mongodb";
export type UsageOperation = "read" | "create" | "update" | "delete";

export type UsageEvent = {
  timestamp: number;
  provider: UsageProvider;
  appId: string;
  collection: string;
  operation: UsageOperation;
  ok: boolean;
  durationMs: number;
};

export type AppDatabaseSize = {
  appId: string;
  bytes: number;
  records: number;
};

export type DatabaseSize = {
  bytes: number;
  records: number;
  collections: number;
  unassignedBytes: number;
  unassignedRecords: number;
  calculatedAt: number;
  updatedAt?: number;
  status: "ready" | "needs-recalculation";
  byApp?: AppDatabaseSize[];
};

type UsageData = {
  schemaVersion: number;
  autoCalculate: boolean;
  events: UsageEvent[];
  sizes: Partial<Record<UsageProvider, DatabaseSize>>;
};

// Keep this file outside every measured provider so it never counts itself.
const FILE_PATH = path.join(
  process.cwd(),
  "src",
  "MainApp",
  "data",
  "database-usage.json",
);
const EMPTY: UsageData = {
  schemaVersion: 3,
  autoCalculate: true,
  events: [],
  sizes: {},
};

const globalQueue = globalThis as typeof globalThis & {
  __databaseUsageQueue?: Promise<void>;
};
let queue = globalQueue.__databaseUsageQueue ?? Promise.resolve();

// Keep simultaneous writes in order so one update cannot erase another.
async function locked<T>(work: () => Promise<T>): Promise<T> {
  const previous = queue;
  let release!: () => void;

  queue = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalQueue.__databaseUsageQueue = queue;
  await previous;

  try {
    return await work();
  } finally {
    release();
  }
}

// Read the saved table and flag old totals for one clean rebuild.
async function readData(): Promise<UsageData> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });

  try {
    const parsed = JSON.parse(
      await readFile(FILE_PATH, "utf8"),
    ) as Partial<UsageData>;
    const sizes =
      parsed.sizes && typeof parsed.sizes === "object"
        ? parsed.sizes
        : {};

    // Version 3 separates mini-app data from other database records.
    if (parsed.schemaVersion !== 3) {
      for (const size of Object.values(sizes)) {
        if (size) size.status = "needs-recalculation";
      }
    }

    return {
      schemaVersion: 3,
      autoCalculate:
        typeof parsed.autoCalculate === "boolean"
          ? parsed.autoCalculate
          : true,
      events: Array.isArray(parsed.events) ? parsed.events : [],
      sizes,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }

    return structuredClone(EMPTY);
  }
}

// Replace the saved table safely so a partial write cannot corrupt it.
async function writeData(data: UsageData): Promise<void> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });

  const temp = FILE_PATH + "." + randomUUID() + ".tmp";

  try {
    await writeFile(temp, JSON.stringify(data, null, 2), {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
    await rename(temp, FILE_PATH);
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    throw error;
  }
}

// Match a collection to its mini-app; shared data stays outside app totals.
export function getUsageAppIdForCollection(
  collection: string,
): string | null {
  return (
    Object.entries(MINI_APP_SWITCHES).find(([, app]) =>
      (app.tablePrefix && collection.startsWith(app.tablePrefix)) ||
      app.collections?.includes(collection),
    )?.[0] ?? null
  );
}

// Use one size formula for scans, app writes, and migration writes.
function recordBytes(record: unknown): number {
  return Buffer.byteLength(
    JSON.stringify(record) ?? "null",
    "utf8",
  );
}

// Save each database request so dashboard history survives restarts.
export async function trackRequest(event: UsageEvent): Promise<void> {
  await locked(async () => {
    const data = await readData();
    data.events.push(event);

    // Keep the latest 10,000 events so this file stays small.
    if (data.events.length > 10000) {
      data.events.splice(0, data.events.length - 10000);
    }

    await writeData(data);
  });
}

// Update the database total and its app or shared-data total together.
export async function trackRecordChange(
  provider: UsageProvider,
  collection: string,
  before: unknown | null,
  after: unknown | null,
): Promise<void> {
  const byteChange =
    (after ? recordBytes(after) : 0) -
    (before ? recordBytes(before) : 0);
  const recordChange = (after ? 1 : 0) - (before ? 1 : 0);

  if (!Number.isFinite(byteChange) || !Number.isFinite(recordChange)) {
    return;
  }

  await locked(async () => {
    const data = await readData();
    const current = data.sizes[provider];

    // A first scan creates the baseline; changes before it are included there.
    if (!current || current.status !== "ready") return;

    const appId = getUsageAppIdForCollection(collection);

    // A ready baseline must include both app and shared-data breakdowns.
    if (!current.byApp) {
      current.status = "needs-recalculation";
      current.updatedAt = Date.now();
      await writeData(data);
      return;
    }

    const appEntry = appId
      ? current.byApp.find((item) => item.appId === appId)
      : undefined;

    const nextDatabaseBytes = current.bytes + byteChange;
    const nextDatabaseRecords = current.records + recordChange;
    const nextAppBytes = appEntry
      ? appEntry.bytes + byteChange
      : byteChange;
    const nextAppRecords = appEntry
      ? appEntry.records + recordChange
      : recordChange;
    const nextUnassignedBytes = appId
      ? current.unassignedBytes ?? 0
      : (current.unassignedBytes ?? 0) + byteChange;
    const nextUnassignedRecords = appId
      ? current.unassignedRecords ?? 0
      : (current.unassignedRecords ?? 0) + recordChange;

    // Never save negative totals; flag the snapshot for a fresh scan.
    if (
      nextDatabaseBytes < 0 ||
      nextDatabaseRecords < 0 ||
      (appId && (nextAppBytes < 0 || nextAppRecords < 0)) ||
      nextUnassignedBytes < 0 ||
      nextUnassignedRecords < 0
    ) {
      current.status = "needs-recalculation";
      current.updatedAt = Date.now();
      await writeData(data);
      return;
    }

    // The database total includes every record, not just mini-app records.
    current.bytes = nextDatabaseBytes;
    current.records = nextDatabaseRecords;

    if (appId) {
      current.byApp ??= [];

      if (appEntry) {
        appEntry.bytes = nextAppBytes;
        appEntry.records = nextAppRecords;
      } else {
        current.byApp.push({
          appId,
          bytes: byteChange,
          records: recordChange,
        });
      }

      current.byApp = current.byApp.filter(
        (item) => item.bytes > 0 || item.records > 0,
      );
    } else {
      current.unassignedBytes = nextUnassignedBytes;
      current.unassignedRecords = nextUnassignedRecords;
    }

    current.updatedAt = Date.now();
    await writeData(data);
  });
}

// Save one complete scan containing total, app, and shared-data sizes.
export async function saveDatabaseSize(
  provider: UsageProvider,
  size: Omit<DatabaseSize, "calculatedAt" | "status">,
): Promise<void> {
  await locked(async () => {
    const data = await readData();
    const now = Date.now();

    data.sizes[provider] = {
      ...size,
      calculatedAt: now,
      updatedAt: now,
      status: "ready",
    };

    await writeData(data);
  });
}

// Read the saved snapshot without scanning provider records.
export async function getUsageData(): Promise<UsageData> {
  return locked(readData);
}

// Save the admin's choice for automatic first-time calculation.
export async function setAutoCalculate(enabled: boolean): Promise<void> {
  await locked(async () => {
    const data = await readData();
    data.autoCalculate = enabled;
    await writeData(data);
  });
}

// Mark totals as uncertain when a record change could not be measured.
export async function markSizeNeedsRecalculation(
  provider: UsageProvider,
): Promise<void> {
  await locked(async () => {
    const data = await readData();
    const current = data.sizes[provider];

    if (!current) return;

    current.status = "needs-recalculation";
    current.updatedAt = Date.now();
    await writeData(data);
  });
}
