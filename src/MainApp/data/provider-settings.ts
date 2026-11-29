import "server-only";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type ActiveProviderSettings = { database: "local-json" | "appwrite"; auth: "local_session" };
const FILE_PATH = path.join(process.cwd(), "src", "MainApp", "data", "provider-settings.json");
const DEFAULTS: ActiveProviderSettings = { database: "local-json", auth: "local_session" };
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
    if (!["local-json", "appwrite"].includes(String(value.database)) || value.auth !== "local_session") {
      throw new Error("Provider settings file contains an unsupported provider selection.");
    }
    return { database: value.database as ActiveProviderSettings["database"], auth: "local_session" };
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
  setDatabase: (database: ActiveProviderSettings["database"]) => locked(async () => {
    const current = await readSettings();
    const next = { ...current, database };
    await writeSettings(next);
    return next;
  }),
};
