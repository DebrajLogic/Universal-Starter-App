import { NextResponse } from "next/server";
import { localJsonAuth } from "@/MainApp/data/local-auth";
import { providerSettings } from "@/MainApp/data/provider-settings";
import { getUsageData } from "@/MainApp/adapters/db/usage-tracker";
import { isDatabaseAdapterConfigured, type DatabaseAdapterKey } from "@/MainApp/adapters/db";

export async function GET() {
  const user = await localJsonAuth.getCurrentUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ ok: false, error: "Super Admin access required." }, { status: 403 });
  }

  // Usage page visits read the saved totals. They never trigger a full scan.
  const [settings, saved] = await Promise.all([providerSettings.get(), getUsageData()]);
  const keys: DatabaseAdapterKey[] = ["local-json", "appwrite", "mongodb"];
  const usage: Record<string, {
    configured: boolean;
    enabled: boolean;
    bytes: number | null;
    estimatedBytes: number | null;
    records: number;
    collections: number;
    unassignedBytes: number;
    unassignedRecords: number;
    calculatedAt: number | null;
    updatedAt: number | null;
    status: string;
    note: string;
  }> = {};

  const byApp: Array<{ database: DatabaseAdapterKey; appId: string; bytes: number; records: number }> = [];

  for (const key of keys) {
    const configured = isDatabaseAdapterConfigured(key);
    const enabled = settings.availableDatabases.includes(key);
    const size = saved.sizes[key];
    usage[key] = {
      configured,
      enabled,
      bytes: null,
      estimatedBytes: size?.bytes ?? null,
      records: size?.records ?? 0,
      collections: size?.collections ?? 0,
      unassignedBytes: size?.unassignedBytes ?? 0,
      unassignedRecords: size?.unassignedRecords ?? 0,
      calculatedAt: size?.calculatedAt ?? null,
      updatedAt: size?.updatedAt ?? size?.calculatedAt ?? null,
      status: size?.status ?? "not-calculated",
      note: !configured
        ? "Provider is not configured."
        : size?.status === "needs-recalculation"
          ? "The saved total may be out of date. Run a full recalculation to repair it."
          : size
            ? "Database total includes mini-app and shared records. Provider indexes and internal storage overhead are not included."
            : "No saved size yet. Run the first calculation to create a baseline.",
    };
    for (const app of size?.byApp ?? []) {
      byApp.push({ database: key, ...app });
    }
  }

  return NextResponse.json({
    ok: true,
    autoCalculate: saved.autoCalculate,
    usage,
    byApp,
    note: "Saved database-size estimates. Opening this page reads the saved totals and does not scan database records.",
  }, { headers: { "Cache-Control": "no-store" } });
}
