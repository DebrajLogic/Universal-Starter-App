import "server-only";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type DatabaseProvider = "local-json" | "appwrite" | "mongodb";
export type MiniAppProviderSettings = { enabled: boolean; database: DatabaseProvider; auth: "local_session" };
export type ActiveProviderSettings = {
  database: DatabaseProvider;
  auth: "local_session";
  availableDatabases: DatabaseProvider[];
  miniApps: Record<string, MiniAppProviderSettings>;
};
const FILE_PATH = path.join(process.cwd(), "src", "MainApp", "data", "provider-settings.json");
const DEFAULTS: ActiveProviderSettings = {
  database: "local-json",
  auth: "local_session",
  availableDatabases: ["local-json", "appwrite", "mongodb"],
  miniApps: {},
};
const globalSettings = globalThis as typeof globalThis & { __mainAppProviderSettingsQueue?: Promise<void> };
let queue = globalSettings.__mainAppProviderSettingsQueue ?? Promise.resolve();

async function locked<T>(fn: () => Promise<T>): Promise<T> {
  const previous = queue;
  let release!: () => void;
  queue = new Promise<void>(resolve => { release = resolve; });
  globalSettings.__mainAppProviderSettingsQueue = queue;
  await previous;
  try { return await fn(); } finally { release(); }
}

async function readSettings(): Promise<ActiveProviderSettings> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  try {
    const value = JSON.parse(await readFile(FILE_PATH, "utf8")) as Partial<ActiveProviderSettings>;
    if (!["local-json", "appwrite", "mongodb"].includes(String(value.database)) || value.auth !== "local_session") {
      throw new Error("Provider settings file contains an unsupported provider selection.");
    }
    const miniApps: Record<string, MiniAppProviderSettings> = {};
    if (value.miniApps && typeof value.miniApps === "object") {
      for (const [id, item] of Object.entries(value.miniApps)) {
        if (item && typeof item.enabled === "boolean" &&
          (item.database === "local-json" || item.database === "appwrite" || item.database === "mongodb") &&
          item.auth === "local_session") {
          miniApps[id] = { enabled: item.enabled, database: item.database, auth: "local_session" };
        }
      }
    }
    const allowed: DatabaseProvider[] = Array.isArray(value.availableDatabases)
      ? value.availableDatabases.filter((item): item is DatabaseProvider =>
          item === "local-json" || item === "appwrite" || item === "mongodb")
      : [...DEFAULTS.availableDatabases];
    const availableDatabases: DatabaseProvider[] = allowed.length
      ? Array.from(new Set<DatabaseProvider>(allowed))
      : ["local-json"];
    if (!availableDatabases.includes(value.database as DatabaseProvider)) {
      availableDatabases.push(value.database as DatabaseProvider);
    }
    return { database: value.database as DatabaseProvider, auth: "local_session", availableDatabases, miniApps };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await writeSettings(DEFAULTS);
    return DEFAULTS;
  }
}

async function writeSettings(value: ActiveProviderSettings): Promise<void> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  const temp = FILE_PATH + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, JSON.stringify(value, null, 2), { encoding: "utf8", mode: 0o600, flag: "wx" });
    await rename(temp, FILE_PATH);
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    throw error;
  }
}

export const providerSettings = {
  get: () => locked(readSettings),
  // Resolve global and mini-app choices from one file read. No cache means
  // provider changes take effect on the very next database request.
  getResolved: (
    appId: string,
    fallback?: Omit<MiniAppProviderSettings, "database">,
  ) => locked(async () => {
    const global = await readSettings();
    return {
      global,
      miniApp: fallback
        ? global.miniApps[appId] ?? fallback
        : undefined,
    };
  }),
  setDatabaseAvailability: (database: DatabaseProvider, enabled: boolean) => locked(async () => {
    const current = await readSettings();
    const availableDatabases = enabled
      ? Array.from(new Set([...current.availableDatabases, database]))
      : current.availableDatabases.filter((item) => item !== database);
    if (!availableDatabases.length) throw new Error("At least one database provider must remain available.");
    const next = { ...current, availableDatabases };
    await writeSettings(next);
    return next;
  }),
  setDatabase: (database: DatabaseProvider) => locked(async () => {
    const current = await readSettings();
    const next = { ...current, database };
    await writeSettings(next);
    return next;
  }),
  getMiniApp: (appId: string, fallback: MiniAppProviderSettings) => locked(async () => {
    const current = await readSettings();
    return current.miniApps[appId] ?? fallback;
  }),
  getMiniApps: (fallbacks: Record<string, MiniAppProviderSettings>) => locked(async () => {
    const current = await readSettings();
    return Object.fromEntries(Object.entries(fallbacks).map(([id, fallback]) => [id, current.miniApps[id] ?? fallback]));
  }),
  setMiniApp: (appId: string, patch: Partial<MiniAppProviderSettings>, fallback: MiniAppProviderSettings) => locked(async () => {
    const current = await readSettings();
    const existing = current.miniApps[appId] ?? fallback;
    const nextValue: MiniAppProviderSettings = {
      enabled: typeof patch.enabled === "boolean" ? patch.enabled : existing.enabled,
      database: patch.database === "local-json" || patch.database === "appwrite" || patch.database === "mongodb" ? patch.database : existing.database,
      auth: "local_session",
    };
    const next = { ...current, miniApps: { ...current.miniApps, [appId]: nextValue } };
    await writeSettings(next);
    return nextValue;
  }),
};
