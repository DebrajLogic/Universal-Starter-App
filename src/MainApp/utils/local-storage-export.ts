// ============================================================================
// MAINAPP LOCAL STORAGE EXPORT
// Location: src/MainApp/utils/local-storage-export.ts
// Purpose: Export browser LocalStorage as a namespaced JSON document.
// This utility is read-only. It never removes or changes stored values.
// ============================================================================

import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";

export type LocalStorageExportEntry = {
  key: string;
  data: unknown;
  valueFormat: "json" | "text";
};

export type LocalStorageMiniAppGroup = {
  name: string;
  tablePrefix: string;
  entries: LocalStorageExportEntry[];
};

export type LocalStorageJsonExport = {
  format: "mainapp-local-storage-export";
  version: 1;
  exportedAt: string;
  source: "window.localStorage";
  totalKeys: number;
  miniApps: Record<string, LocalStorageMiniAppGroup>;
  shared: LocalStorageExportEntry[];
  unassigned: LocalStorageExportEntry[];
};

type StorageLike = Pick<Storage, "length" | "key" | "getItem">;

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

/**
 * Finds the mini-app that owns a storage key.
 *
 * MainApp database keys use the format app_db_<collection>. Collection
 * prefixes come from MINI_APP_SWITCHES. Other keys are matched against the
 * mini-app slug or normalized display name. Unknown keys are never guessed.
 */
function findMiniAppForKey(key: string): string | null {
  const normalizedKey = normalizeKey(key);
  const databaseCollection = key.startsWith("app_db_")
    ? key.slice("app_db_".length)
    : null;

  for (const [slug, config] of Object.entries(MINI_APP_SWITCHES)) {
    const normalizedSlug = normalizeKey(slug);
    const normalizedName = normalizeKey(config.name);
    const normalizedPrefix = normalizeKey(config.tablePrefix);

    if (
      (databaseCollection && config.tablePrefix && databaseCollection.startsWith(config.tablePrefix)) ||
      normalizedKey === normalizedSlug ||
      normalizedKey.startsWith(`${normalizedSlug}_`) ||
      normalizedKey.endsWith(`_${normalizedSlug}`) ||
      normalizedKey.includes(`_${normalizedSlug}_`) ||
      normalizedKey === normalizedName ||
      normalizedKey.startsWith(`${normalizedName}_`) ||
      (normalizedPrefix && normalizedKey.includes(normalizedPrefix))
    ) {
      return slug;
    }
  }

  return null;
}

function readEntry(storage: StorageLike, key: string): LocalStorageExportEntry {
  const rawValue = storage.getItem(key) ?? "";

  try {
    return {
      key,
      data: JSON.parse(rawValue) as unknown,
      valueFormat: "json",
    };
  } catch {
    return {
      key,
      data: rawValue,
      valueFormat: "text",
    };
  }
}

/**
 * Reads every key from LocalStorage and returns a structured JSON-ready export.
 *
 * Pass a Storage-like object to test or export another storage area. When
 * omitted, the browser's window.localStorage is used.
 *
 * This function is intentionally read-only: it does not clear, rename, or
 * modify any LocalStorage key.
 */
export function exportLocalStorageToJson(
  storage?: StorageLike
): LocalStorageJsonExport {
  if (typeof window === "undefined" && !storage) {
    throw new Error("LocalStorage export can only run in a browser.");
  }

  let source: StorageLike;

  try {
    source = storage ?? window.localStorage;
    // Accessing length also confirms that browser storage is available.
    void source.length;
  } catch {
    throw new Error("Unable to access browser LocalStorage. Check storage permissions.");
  }

  const miniApps: LocalStorageJsonExport["miniApps"] = {};
  const shared: LocalStorageExportEntry[] = [];
  const unassigned: LocalStorageExportEntry[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const key = source.key(index);
    if (key === null) continue;

    const entry = readEntry(source, key);
    const miniAppSlug = findMiniAppForKey(key);

    if (miniAppSlug) {
      const config = MINI_APP_SWITCHES[miniAppSlug];
      miniApps[miniAppSlug] ??= {
        name: config.name,
        tablePrefix: config.tablePrefix,
        entries: [],
      };
      miniApps[miniAppSlug].entries.push(entry);
    } else if (/^(theme|locale|language|appearance|color.?scheme)(_|$)/i.test(key)) {
      shared.push(entry);
    } else {
      unassigned.push(entry);
    }
  }

  return {
    format: "mainapp-local-storage-export",
    version: 1,
    exportedAt: new Date().toISOString(),
    source: "window.localStorage",
    totalKeys: Object.values(miniApps).reduce((total, group) => total + group.entries.length, 0)
      + shared.length
      + unassigned.length,
    miniApps,
    shared,
    unassigned,
  };
}

/**
 * Returns the export as a formatted JSON string, ready to save or send to
 * a server-side import action.
 */
export function stringifyLocalStorageExport(
  storage?: StorageLike
): string {
  return JSON.stringify(exportLocalStorageToJson(storage), null, 2);
}
