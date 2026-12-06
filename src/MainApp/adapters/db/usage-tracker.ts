import "server-only";

import { appendFile, mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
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
// Append-only request history avoids rewriting the size snapshot for each call.
const EVENTS_PATH = path.join(
  process.cwd(),
  "src",
  "MainApp",
  "data",
  "database-usage-events.jsonl",
);
const MAX_SAVED_EVENTS = 10000;
const MAX_EVENT_LOG_BYTES = 2 * 1024 * 1024;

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

// Read the append-only history only when the dashboard asks for it.
async function readEventLog(): Promise<UsageEvent[]> {
  try {
    const content = await readFile(EVENTS_PATH, "utf8");
    return content
      .split("\n")
      .filter(Boolean)
      .flatMap((line) => {
        try {
          const value: unknown = JSON.parse(line);
          return value && typeof value === "object" &&
            typeof (value as UsageEvent).timestamp === "number"
            ? [value as UsageEvent]
            : [];
        } catch {
          return [];
        }
      })
      .slice(-MAX_SAVED_EVENTS);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

// Save one small line per request. The size snapshot stays untouched.
export async function trackRequest(event: UsageEvent): Promise<void> {
  await locked(async () => {
    await mkdir(path.dirname(EVENTS_PATH), { recursive: true });
    await appendFile(
      EVENTS_PATH,
      JSON.stringify(event) + "\n",
      { encoding: "utf8", mode: 0o600 },
    );

    const fileStats = await stat(EVENTS_PATH);
    if (fileStats.size <= MAX_EVENT_LOG_BYTES) return;

    // Compact only after the log grows past its limit, not on every request.
    const recentEvents = await readEventLog();
    const temp = EVENTS_PATH + "." + randomUUID() + ".tmp";

    try {
      await writeFile(
        temp,
        recentEvents.map((item) => JSON.stringify(item)).join("\n") +
          (recentEvents.length ? "\n" : ""),
        { encoding: "utf8", mode: 0o600, flag: "wx" },
      );
      await rename(temp, EVENTS_PATH);
    } catch (error) {
      await unlink(temp).catch(() => undefined);
      throw error;
    }
  });
}

// Apply many related record changes with one snapshot read and one file write.
export async function trackRecordChanges(
  provider: UsageProvider,
  changes: Array<{
    collection: string;
    before: unknown | null;
    after: unknown | null;
  }>,
): Promise<void> {
  const measured = changes.flatMap((change) => {
    const byteChange =
      (change.after ? recordBytes(change.after) : 0) -
      (change.before ? recordBytes(change.before) : 0);
    const recordChange =
      (change.after ? 1 : 0) - (change.before ? 1 : 0);

    return Number.isFinite(byteChange) && Number.isFinite(recordChange)
      ? [{ ...change, byteChange, recordChange }]
      : [];
  });

  if (!measured.length) return;

  await locked(async () => {
    const data = await readData();
    const current = data.sizes[provider];

    // A first scan creates the baseline; changes before it are included there.
    if (!current || current.status !== "ready") return;

    // A ready baseline must include both app and shared-data breakdowns.
    if (!current.byApp) {
      current.status = "needs-recalculation";
      current.updatedAt = Date.now();
      await writeData(data);
      return;
    }

    for (const change of measured) {
      const appId = getUsageAppIdForCollection(change.collection);
      const appEntry = appId
        ? current.byApp.find((item) => item.appId === appId)
        : undefined;

      const nextDatabaseBytes = current.bytes + change.byteChange;
      const nextDatabaseRecords = current.records + change.recordChange;
      const nextAppBytes = appEntry
        ? appEntry.bytes + change.byteChange
        : change.byteChange;
      const nextAppRecords = appEntry
        ? appEntry.records + change.recordChange
        : change.recordChange;
      const nextUnassignedBytes = appId
        ? current.unassignedBytes ?? 0
        : (current.unassignedBytes ?? 0) + change.byteChange;
      const nextUnassignedRecords = appId
        ? current.unassignedRecords ?? 0
        : (current.unassignedRecords ?? 0) + change.recordChange;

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
            bytes: change.byteChange,
            records: change.recordChange,
          });
        }

        current.byApp = current.byApp.filter(
          (item) => item.bytes > 0 || item.records > 0,
        );
      } else {
        current.unassignedBytes = nextUnassignedBytes;
        current.unassignedRecords = nextUnassignedRecords;
      }
    }

    current.updatedAt = Date.now();
    await writeData(data);
  });
}

// Keep the single-record API for normal CRUD writes.
export async function trackRecordChange(
  provider: UsageProvider,
  collection: string,
  before: unknown | null,
  after: unknown | null,
): Promise<void> {
  await trackRecordChanges(provider, [{ collection, before, after }]);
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
  return locked(async () => {
    const data = await readData();
    const appendedEvents = await readEventLog();

    // Merge old saved history with new events for the existing dashboard UI.
    data.events = [...data.events, ...appendedEvents]
      .sort((left, right) => left.timestamp - right.timestamp)
      .slice(-MAX_SAVED_EVENTS);

    return data;
  });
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
