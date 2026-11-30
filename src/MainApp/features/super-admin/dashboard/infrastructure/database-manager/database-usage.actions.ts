"use server";

import { auth } from "@/MainApp/server";
import { getUsageData } from "@/MainApp/adapters/db/usage-tracker";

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
  const providers = ["local-json", "appwrite", "mongodb"] as const;
  const series = Array.from({ length: 24 }, (_, index) => {
    const start = windowStart + index * 60 * 60 * 1000;
    const end = start + 60 * 60 * 1000;
    const bucketEvents = events.filter((event) => event.timestamp >= start && event.timestamp < end);
    return {
      hour: new Date(start).toLocaleTimeString([], { hour: "numeric" }),
      total: bucketEvents.length,
      counts: Object.fromEntries(providers.map((provider) => [
        provider,
        bucketEvents.filter((event) => event.provider === provider).length,
      ])) as Record<(typeof providers)[number], number>,
    };
  });

  const byDatabase = Object.fromEntries(providers.map((provider) => {
    const matching = events.filter((event) => event.provider === provider);
    return [provider, {
      total: matching.length,
      successful: matching.filter((event) => event.ok).length,
      failed: matching.filter((event) => !event.ok).length,
      averageMs: matching.length
        ? Math.round(matching.reduce((sum, event) => sum + event.durationMs, 0) / matching.length)
        : 0,
    }];
  }));

  const byApp = Object.entries(
    events.reduce<Record<string, number>>((totals, event) => {
      totals[event.appId] = (totals[event.appId] ?? 0) + 1;
      return totals;
    }, {})
  ).map(([appId, total]) => ({ appId, total })).sort((a, b) => b.total - a.total);

  return {
    ok: true as const,
    total: events.length,
    successful: events.filter((event) => event.ok).length,
    failed: events.filter((event) => !event.ok).length,
    averageMs: events.length
      ? Math.round(events.reduce((sum, event) => sum + event.durationMs, 0) / events.length)
      : 0,
    series,
    byDatabase,
    byApp,
    note: "Saved request history. The dashboard shows the latest 24 hours of tracked operations.",
  };
}
