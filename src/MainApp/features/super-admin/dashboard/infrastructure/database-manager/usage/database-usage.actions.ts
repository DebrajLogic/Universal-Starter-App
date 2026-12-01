"use server";

import { auth } from "@/MainApp/server";
import {
  getUsageAppIdForCollection,
  getUsageData,
  markSizeNeedsRecalculation,
  saveDatabaseSize,
  setAutoCalculate,
  type UsageProvider,
} from "@/MainApp/adapters/db/usage-tracker";
import {
  getDbAdapterByKey,
  isDatabaseAdapterConfigured,
  type DatabaseAdapterKey,
} from "@/MainApp/adapters/db";

// =============================================================================
// REQUEST METRICS (Summarize tracked database operations)
// =============================================================================

export async function getDatabaseUsageMetrics() {
  const user = await auth.getCurrentUser();
  if (!user || user.role !== "super_admin") {
    return { ok: false as const, error: "Super Admin access required." };
  }

  const now = Date.now();
  const windowStart = now - 24 * 60 * 60 * 1000;
  // Read saved request history so dashboard metrics survive server restarts.
  const savedUsage = await getUsageData();
  const events = savedUsage.events.filter((event) => event.timestamp >= windowStart);
  // Keep provider names in one list so every database gets a row.
  const providers = ["local-json", "appwrite", "mongodb"] as const;

  // Count each provider's requests in every hour of the 24-hour window.
  const series = Array.from({ length: 24 }, (_, index) => {
    const start = windowStart + index * 60 * 60 * 1000;
    const end = start + 60 * 60 * 1000;
    const bucketEvents = events.filter((event) =>
      event.timestamp >= start && event.timestamp < end
    );

    return {
      hour: new Date(start).toLocaleTimeString([], { hour: "numeric" }),
      total: bucketEvents.length,
      counts: Object.fromEntries(
        providers.map((provider) => [
          provider,
          bucketEvents.filter(
            (event) => event.provider === provider
          ).length,
        ])
      ) as Record<(typeof providers)[number], number>,
    };
  });

  // Calculate average and 95th-percentile time for each database.
  const byDatabase = Object.fromEntries(providers.map((provider) => {
    const matching = events.filter((event) => event.provider === provider);
    const durations = matching
      .map((event) => event.durationMs)
      .sort((first, second) => first - second);
    const p95Index = Math.max(0, Math.ceil(durations.length * 0.95) - 1);

    return [provider, {
      total: matching.length,
      successful: matching.filter((event) => event.ok).length,
      failed: matching.filter((event) => !event.ok).length,
      averageMs: matching.length
        ? Math.round(
            matching.reduce((sum, event) => sum + event.durationMs, 0) /
            matching.length
          )
        : 0,
      p95Ms: durations[p95Index] ?? 0,
    }];
  }));

  const byOperation = Object.fromEntries((["read", "create", "update", "delete"] as const).map((operation) => [
    operation,
    events.filter((event) => event.operation === operation).length,
  ]));

  // Keep app and database together so request counts match storage rows.
  const appTotals = events.reduce<Record<string, {
    appId: string;
    provider: (typeof providers)[number];
    total: number;
  }>>((totals, event) => {
    const key = event.provider + ":" + event.appId;
    totals[key] ??= {
      appId: event.appId,
      provider: event.provider,
      total: 0,
    };
    totals[key].total += 1;
    return totals;
  }, {});

  const byApp = Object.values(appTotals)
    .sort((first, second) => second.total - first.total);

  return {
    ok: true as const,
    total: events.length,
    successful: events.filter((event) => event.ok).length,
    failed: events.filter((event) => !event.ok).length,
    averageMs: events.length
      ? Math.round(
          events.reduce((sum, event) => sum + event.durationMs, 0) /
          events.length
        )
      : 0,
    p95Ms: events.length
      ? [...events]
          .map((event) => event.durationMs)
          .sort((first, second) => first - second)[
            Math.max(0, Math.ceil(events.length * 0.95) - 1)
          ] ?? 0
      : 0,
    series,
    byDatabase,
    byOperation,
    byApp,
    note: "Saved request history. Shows the latest 24 hours, with up to 10,000 recent operations retained.",
  };
}


// =============================================================================
// USAGE SETTINGS AND STORAGE SCANS
// =============================================================================

/** Check Super Admin access before changing or rebuilding usage data. */
async function requireUsageAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || user.role !== "super_admin") throw new Error("Super Admin access required.");
}

/** Return the saved auto-calculate preference. */
export async function getUsagePreference() {
  try {
    await requireUsageAdmin();
    const data = await getUsageData();
    return { ok: true as const, autoCalculate: data.autoCalculate };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Could not load this preference." };
  }
}

/** Save the Auto-Calculate switch choice. */
export async function updateUsagePreference(enabled: boolean) {
  try {
    await requireUsageAdmin();
    await setAutoCalculate(enabled);
    return { ok: true as const, autoCalculate: enabled };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Could not save this preference." };
  }
}

/**
 * Build a fresh baseline for each configured provider.
 * The scan reads one collection at a time, then saves only its totals.
 * Every configured provider exposes the same getPage() contract.
 * Local JSON reads its collection once and returns the requested slice; remote
 * providers use their native paging support.
 */
export async function calculateDatabaseSize(
  options: { onlyNeedsCalculation?: boolean } = {},
) {
  try {
    await requireUsageAdmin();
    const providers: DatabaseAdapterKey[] = ["local-json", "appwrite", "mongodb"];
    const savedUsage = await getUsageData();
    const results: Record<string, {
      bytes: number;
      records: number;
      collections: number;
      unassignedBytes: number;
      unassignedRecords: number;
      calculatedAt: number;
      status: string;
      byApp: Array<{
        appId: string;
        bytes: number;
        records: number;
      }>;
    }> = {};
    const errors: Record<string, string> = {};

    for (const provider of providers) {
      if (!isDatabaseAdapterConfigured(provider)) continue;

      // Automatic first-time setup skips providers that already have a baseline.
      if (
        options.onlyNeedsCalculation &&
        savedUsage.sizes[provider]?.status === "ready"
      ) {
        continue;
      }

      try {
        const adapter = await getDbAdapterByKey(provider);
        const listed = await adapter.listCollections();

        // Include system collections when the provider grants read access.
        // The Mongo adapter exposes these as read-only; writes remain blocked.
        const collections = listed;

        let bytes = 0;
        let records = 0;
        let unassignedBytes = 0;
        let unassignedRecords = 0;
        const byApp: Record<string, { appId: string; bytes: number; records: number }> = {};

        // Every adapter must provide getPage(). Local JSON returns its full
        // collection in one page because its storage is a single JSON file.
        for (const collection of collections) {
          // Use the same mini-app match as live writes and migrations.
          const appId = getUsageAppIdForCollection(collection);
          let offset = 0;

          const addPage = (rows: Array<Record<string, unknown> & { id: string }>) => {
            // Measure each record once, then feed both totals from that size.
            // Live writes use this same UTF-8 JSON size formula.
            const pageBytes = rows.reduce(
              (total, row) => total + Buffer.byteLength(JSON.stringify(row) ?? "null", "utf8"),
              0
            );
            bytes += pageBytes;
            records += rows.length;
            if (appId) {
              byApp[appId] ??= { appId, bytes: 0, records: 0 };
              byApp[appId].bytes += pageBytes;
              byApp[appId].records += rows.length;
            } else {
              unassignedBytes += pageBytes;
              unassignedRecords += rows.length;
            }
          };

          if (typeof adapter.db.getPage !== "function") {
            throw new Error("This database adapter does not implement the required getPage() method.");
          }

          // Local JSON stores each database in one file. Asking for one large
          // page avoids re-reading and parsing that file for every 100 records.
          const pageSize = provider === "local-json" ? Number.MAX_SAFE_INTEGER : 100;
          while (true) {
            const rows = await adapter.db.getPage<Record<string, unknown> & { id: string }>(collection, offset, pageSize);
            addPage(rows);
            if (rows.length < pageSize) break;
            offset += rows.length;
          }
        }

        const saved = {
          bytes,
          records,
          collections: collections.length,
          unassignedBytes,
          unassignedRecords,
          byApp: Object.values(byApp),
        };
        await saveDatabaseSize(provider as UsageProvider, saved);
        results[provider] = { ...saved, calculatedAt: Date.now(), status: "ready" };
      } catch (error) {
        // Keep the last known number visible, but clearly mark it as stale.
        await markSizeNeedsRecalculation(provider as UsageProvider).catch(() => undefined);
        errors[provider] = error instanceof Error ? error.message : "Could not scan this database.";
      }
    }

    // A second automatic check can find that another request already built
    // every baseline. Treat that no-op as success instead of showing an error.
    if (
      !Object.keys(results).length &&
      options.onlyNeedsCalculation &&
      !Object.keys(errors).length
    ) {
      return {
        ok: true as const,
        results,
        errors,
        note: "All configured databases already have a saved usage baseline.",
      };
    }

    if (!Object.keys(results).length) {
      return {
        ok: false as const,
        error: Object.values(errors).join(" ") ||
          "No connected database could be scanned.",
      };
    }

    return {
      ok: true as const,
      results,
      errors,
      note: "The database total includes mini-app and shared records. " +
        "Provider indexes and internal storage overhead are not included.",
    };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Database size calculation failed." };
  }
}
