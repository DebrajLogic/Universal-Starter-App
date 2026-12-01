import { NextRequest, NextResponse } from "next/server";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import { localJsonDb } from "@/MainApp/data/local-db";
import { providerSettings } from "@/MainApp/data/provider-settings";
import { getDbAdapterByKey } from "@/MainApp/adapters/db";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import type { LocalStorageExportEntry } from "@/MainApp/utils/local-storage-export";

type TransferGroup = {
  appId: string;
  entries: LocalStorageExportEntry[];
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
      return jsonError("This action accepts same-origin requests only.", 403);
    }
  } catch {
    return jsonError("Invalid request origin.", 403);
  }

  const user = await localJsonAuth.getCurrentUser().catch(() => null);
  if (!user || user.role !== "admin") {
    return jsonError("Only a MainApp admin can transfer data.", 403);
  }

  let body: { target?: unknown; groups?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 2_000_000) return jsonError("Transfer is too large. Export smaller groups and try again.", 413);
    body = JSON.parse(raw) as typeof body;
  } catch {
    return jsonError("Send a valid JSON transfer request.", 400);
  }

  if (body.target !== "local-json" && body.target !== "appwrite") {
    return jsonError("Choose a supported server database.", 400);
  }
  if (!Array.isArray(body.groups) || body.groups.length === 0 || body.groups.length > 20) {
    return jsonError("Choose at least one mini-app data group.", 400);
  }

  const groups = body.groups as TransferGroup[];
  const totalEntries = groups.reduce((count, group) => count + (Array.isArray(group?.entries) ? group.entries.length : 0), 0);
  if (totalEntries === 0 || totalEntries > 1000) {
    return jsonError("Select between 1 and 1,000 storage items per transfer.", 400);
  }

  const settings = await providerSettings.get();
  const destination = body.target;
  const adapter = await getDbAdapterByKey(destination);
  const transferred: Array<{ appId: string; collection: string; count: number; skipped: number }> = [];

  try {
    for (const group of groups) {
      if (!group || typeof group.appId !== "string" || (group.appId !== "mainapp" && !MINI_APP_SWITCHES[group.appId])) {
        return jsonError("The transfer contains an unknown mini-app.", 400);
      }
      if (!Array.isArray(group.entries) || group.entries.length === 0) continue;

      const config = group.appId === "mainapp" ? null : MINI_APP_SWITCHES[group.appId];
      const collection = config ? config.tablePrefix + "legacy_storage" : "mainapp_legacy_storage";
      const transferRecord = { appId: group.appId, collection, count: 0, skipped: 0 };
      transferred.push(transferRecord);
      // Read through the tracked adapter so transfer writes share one usage path.
      const existingRows = await adapter.db.getAll<{
        id: string;
        storageKey?: string;
        importedFrom?: string;
      }>(collection);
      const existingKeys = new Set(
        existingRows
          .filter((row) => row.importedFrom === "browser-localStorage" && typeof row.storageKey === "string")
          .map((row) => row.storageKey as string)
      );

      for (const entry of group.entries) {
        if (
          !entry ||
          typeof entry.key !== "string" ||
          entry.key.length === 0 ||
          entry.key.length > 500 ||
          (entry.valueFormat !== "json" && entry.valueFormat !== "text")
        ) {
          throw new Error("A storage item has an invalid key or value format.");
        }

        if (existingKeys.has(entry.key)) { transferRecord.skipped += 1; continue; }

        await adapter.db.insert(collection, {
          storageKey: entry.key,
          data: entry.data,
          valueFormat: entry.valueFormat,
          importedFrom: "browser-localStorage",
          importedAt: new Date().toISOString(),
        });
        transferRecord.count += 1;
      }
    }
  } catch (error) {
    console.error("[MainApp] Data transfer failed:", error);
    return NextResponse.json({
      ok: false,
      error: error instanceof Error ? error.message : "The transfer failed.",
      transferred,
      partial: transferred.length > 0,
      target: destination,
      activeDatabase: settings.database,
    }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }

  return NextResponse.json({
    ok: true,
    target: destination,
    activeDatabase: settings.database,
    transferred,
    totalTransferred: transferred.reduce((total, item) => total + item.count, 0),
    note: "Source LocalStorage was not changed. Verify the imported records before deleting source keys.",
  }, { headers: { "Cache-Control": "no-store" } });
}
