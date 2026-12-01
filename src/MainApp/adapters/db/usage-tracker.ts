import "server-only";

import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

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

export type DatabaseSize = {
  bytes: number;
  records: number;
  collections: number;
  calculatedAt: number;
  updatedAt?: number;
  status: "ready" | "needs-recalculation";
  byApp?: Array<{ appId: string; bytes: number; records: number }>;
};

type UsageData = {
  schemaVersion: number;
  autoCalculate: boolean;
  events: UsageEvent[];
  sizes: Partial<Record<UsageProvider, DatabaseSize>>;
};

// Keep tracker data outside the measured providers so the tracker never counts itself.
const FILE_PATH = path.join(process.cwd(), "src", "MainApp", "data", "database-usage.json");
const EMPTY: UsageData = {
  schemaVersion: 2,
  autoCalculate: true,
  events: [],
  sizes: {},
};

const globalQueue = globalThis as typeof globalThis & { __databaseUsageQueue?: Promise<void> };
let queue = globalQueue.__databaseUsageQueue ?? Promise.resolve();

/** Serialize file updates so two simultaneous database calls cannot overwrite each other's totals. */
async function locked<T>(work: () => Promise<T>): Promise<T> {
  const previous = queue;
  let release!: () => void;
  queue = new Promise<void>((resolve) => { release = resolve; });
  globalQueue.__databaseUsageQueue = queue;
  await previous;
  try { return await work(); } finally { release(); }
}

async function readData(): Promise<UsageData> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  try {
    const parsed = JSON.parse(await readFile(FILE_PATH, "utf8")) as Partial<UsageData>;
    const sizes =
      parsed.sizes && typeof parsed.sizes === "object"
        ? parsed.sizes
        : {};

    // Rebuild old snapshots once so app totals match their database totals.
    if (parsed.schemaVersion !== 2) {
      for (const size of Object.values(sizes)) {
        if (size) size.status = "needs-recalculation";
      }
    }

    return {
      schemaVersion: 2,
      autoCalculate:
        typeof parsed.autoCalculate === "boolean"
          ? parsed.autoCalculate
          : true,
      events: Array.isArray(parsed.events) ? parsed.events : [],
      sizes,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return structuredClone(EMPTY);
  }
}

async function writeData(data: UsageData): Promise<void> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  const temp = FILE_PATH + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, JSON.stringify(data, null, 2), { encoding: "utf8", mode: 0o600, flag: "wx" });
    await rename(temp, FILE_PATH);
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    throw error;
  }
}

/** Save a request after the provider operation finishes, including failed attempts. */
export async function trackRequest(event: UsageEvent): Promise<void> {
  await locked(async () => {
    const data = await readData();
    data.events.push(event);
    // Keep the latest 10,000 events so the file stays small and fast to read.
    if (data.events.length > 10000) data.events.splice(0, data.events.length - 10000);
    await writeData(data);
  });
}

/** Keep the database total and its owning app total in sync after a write. */
export async function trackSize(
  provider: UsageProvider,
  appId: string,
  byteChange: number,
  recordChange: number,
): Promise<void> {
  if (!Number.isFinite(byteChange) || !Number.isFinite(recordChange)) return;

  await locked(async () => {
    const data = await readData();
    const current = data.sizes[provider];

    if (!current || current.status !== "ready") return;

    // A saved total without app details cannot be updated safely.
    if (!current.byApp) {
      current.status = "needs-recalculation";
      current.updatedAt = Date.now();
      await writeData(data);
      return;
    }

    const appUsage = current.byApp;
    const appEntry = appUsage.find((item) => item.appId === appId);

    // A negative change needs an existing app row to subtract from.
    if (
      (!appEntry && (byteChange < 0 || recordChange < 0)) ||
      current.bytes + byteChange < 0 ||
      current.records + recordChange < 0 ||
      (appEntry &&
        (appEntry.bytes + byteChange < 0 ||
          appEntry.records + recordChange < 0))
    ) {
      current.status = "needs-recalculation";
      current.updatedAt = Date.now();
      await writeData(data);
      return;
    }

    // Apply the same record change to both totals in one saved update.
    current.bytes += byteChange;
    current.records += recordChange;

    if (appEntry) {
      appEntry.bytes += byteChange;
      appEntry.records += recordChange;
    } else {
      appUsage.push({
        appId,
        bytes: byteChange,
        records: recordChange,
      });
    }

    current.byApp = appUsage.filter(
      (item) => item.bytes > 0 || item.records > 0,
    );
    current.updatedAt = Date.now();
    await writeData(data);
  });
}

/** Replace the saved baseline after a complete scan of a provider. */
export async function saveDatabaseSize(provider: UsageProvider, size: Omit<DatabaseSize, "calculatedAt" | "status">): Promise<void> {
  await locked(async () => {
    const data = await readData();
    const now = Date.now();
    data.sizes[provider] = { ...size, calculatedAt: now, updatedAt: now, status: "ready" };
    await writeData(data);
  });
}

/** Read the saved snapshot; dashboard visits do not scan provider data. */
export async function getUsageData(): Promise<UsageData> {
  return locked(readData);
}

export async function setAutoCalculate(enabled: boolean): Promise<void> {
  await locked(async () => {
    const data = await readData();
    data.autoCalculate = enabled;
    await writeData(data);
  });
}


/** Mark a saved total as uncertain when an incremental change could not be measured. */
export async function markSizeNeedsRecalculation(provider: UsageProvider): Promise<void> {
  await locked(async () => {
    const data = await readData();
    const current = data.sizes[provider];
    if (!current) return;
    current.status = "needs-recalculation";
    await writeData(data);
  });
}
