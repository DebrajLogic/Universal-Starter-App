import { NextResponse } from "next/server";
import { stat } from "node:fs/promises";
import path from "node:path";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import { providerSettings } from "@/MainApp/data/provider-settings";
import { getDbAdapterByKey, isDatabaseAdapterConfigured, type DatabaseAdapterKey } from "@/MainApp/adapters/db";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";

function appForCollection(collection: string): string {
  const match = Object.entries(MINI_APP_SWITCHES).find(([, app]) =>
    (app.tablePrefix && collection.startsWith(app.tablePrefix)) || app.collections?.includes(collection)
  );
  return match?.[0] ?? "main-app";
}

export async function GET() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ ok: false, error: "Super Admin access required." }, { status: 403 });
  }

  const settings = await providerSettings.get();
  const keys: DatabaseAdapterKey[] = ["local-json", "appwrite", "mongodb"];
  const usage: Record<string, {
    configured: boolean;
    enabled: boolean;
    bytes: number | null;
    estimatedBytes: number | null;
    records: number;
    collections: number;
    note: string;
  }> = {};
  const appTotals: Record<string, { database: DatabaseAdapterKey; appId: string; bytes: number; records: number }> = {};

  for (const key of keys) {
    const configured = isDatabaseAdapterConfigured(key);
    const enabled = settings.availableDatabases.includes(key);
    if (!configured) {
      usage[key] = {
        configured: false, enabled, bytes: null, estimatedBytes: null,
        records: 0, collections: 0, note: "Provider is not configured.",
      };
      continue;
    }
    if (!enabled) {
      usage[key] = {
        configured: true, enabled: false, bytes: null, estimatedBytes: null,
        records: 0, collections: 0, note: "Provider is disabled. Enable it to measure usage.",
      };
      continue;
    }

    try {
      const adapter = await getDbAdapterByKey(key);
      const stats = (await adapter.getCollectionStats()).filter((item) => !item.name.startsWith("system."));
      let estimatedBytes = 0;
      let records = 0;
      for (const collection of stats) {
        const rows = await adapter.db.getAll<Record<string, unknown> & { id: string }>(collection.name);
        const bytes = Buffer.byteLength(JSON.stringify(rows) ?? "[]", "utf8");
        estimatedBytes += bytes;
        records += rows.length;
        const appId = appForCollection(collection.name);
        const appKey = key + ":" + appId;
        appTotals[appKey] ??= { database: key, appId, bytes: 0, records: 0 };
        appTotals[appKey].bytes += bytes;
        appTotals[appKey].records += rows.length;
      }

      let physicalBytes: number | null = null;
      let note = "Logical data estimate based on stored records. Provider storage overhead is not included.";
      if (key === "local-json") {
        try {
          const filePath = path.join(process.cwd(), "src", "MainApp", "data", "local-db.json");
          physicalBytes = (await stat(filePath)).size;
          note = "Local JSON file size is exact. The estimate counts record data.";
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            physicalBytes = 0;
            note = "The local database file has not been created yet.";
          } else {
            note = "Record size estimate is available; local file size could not be read.";
          }
        }
      } else if (key === "mongodb") {
        try {
          const uri = process.env.MONGODB_URI;
          const dbName = process.env.MONGODB_DB_NAME;
          if (uri && dbName) {
            const { MongoClient } = await import("mongodb");
            const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
            try {
              await client.connect();
              const statsResult = await client.db(dbName).stats();
              physicalBytes = typeof statsResult.storageSize === "number" ? statsResult.storageSize : null;
              note = "MongoDB reports physical storage. The estimate counts record data.";
            } finally {
              await client.close();
            }
          }
        } catch {
          note = "Record size estimate is available; MongoDB physical storage stats are unavailable.";
        }
      }

      usage[key] = {
        configured: true, enabled: true, bytes: physicalBytes,
        estimatedBytes, records, collections: stats.length, note,
      };
    } catch (error) {
      usage[key] = {
        configured: true, enabled: true, bytes: null, estimatedBytes: null,
        records: 0, collections: 0,
        note: error instanceof Error ? error.message : "Could not measure database usage.",
      };
    }
  }

  return NextResponse.json({
    ok: true,
    usage,
    byApp: Object.values(appTotals),
    note: "Appwrite and per-app figures are logical estimates. They may differ from provider billing or physical storage figures.",
  }, { headers: { "Cache-Control": "no-store" } });
}
