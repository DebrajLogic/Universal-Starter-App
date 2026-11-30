"use client";

// ============================================================================
// DATABASE VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import * as Icons from "lucide-react";
import { DATABASE_PROVIDERS } from "@/shared/control-center/provider_registry";
import { StateLabel } from "./StateLabel";
import type { MainAppDashboardViewProps, DatabaseProvider } from "./types";

export function DatabaseView({ databaseUsage, setDatabaseUsage, activeDatabase, databaseChecks, testDatabase, activateDatabase, providerBusy, providerMessage }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATABASE-VIEW" className="space-y-3">
            <section className="rounded-xl border border-color_3 bg-color_2/50 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div><h2 className="text-sm font-semibold">Database storage used</h2><p className="mt-1 text-xs text-color_5">Reported size for each configured database.</p></div>
                <button type="button" onClick={() => { setDatabaseUsage(null); fetch("/api/control-center/database-usage", { cache: "no-store" }).then((response) => response.json()).then((result) => { if (result.ok) setDatabaseUsage(result.usage); }).catch(() => undefined); }} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Refresh</button>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {DATABASE_PROVIDERS.filter((provider) => ["local-json", "appwrite", "mongodb"].includes(provider.id)).map((provider) => {
                  const usage = databaseUsage?.[provider.id];
                  const size = usage?.bytes === null || usage?.bytes === undefined ? "Not available" : usage.bytes < 1024 ? usage.bytes + " B" : usage.bytes < 1024 * 1024 ? (usage.bytes / 1024).toFixed(1) + " KB" : usage.bytes < 1024 * 1024 * 1024 ? (usage.bytes / (1024 * 1024)).toFixed(2) + " MB" : (usage.bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
                  return <div key={provider.id} className="rounded-lg border border-color_3 bg-color_1 p-3"><p className="text-xs font-medium text-color_5">{provider.name}</p><p className="mt-1 text-lg font-bold tabular-nums">{size}</p><p className="mt-1 text-[10px] leading-4 text-color_5">{usage?.note ?? "Loading storage information…"}</p></div>;
                })}
              </div>
            </section>
            {DATABASE_PROVIDERS.filter((provider) => ["local-json", "appwrite", "mongodb"].includes(provider.id)).map((provider) => { const active = activeDatabase === provider.id; const state = databaseChecks[provider.id] ?? "unknown"; return <article key={provider.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-color_3 bg-color_2/40 p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_2 text-color_6"><Icons.Database size={18}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{provider.name}</h2>{active && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600">Active</span>}</div><div className="mt-2"><StateLabel state={state}/></div></div><div className="flex items-center gap-2"><button type="button" onClick={() => void testDatabase(provider.id)} disabled={state === "checking"} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6 disabled:opacity-50">{state === "checking" ? "Testing…" : "Test connection"}</button>{!active && <button type="button" onClick={() => void activateDatabase(provider.id as DatabaseProvider)} disabled={databaseChecks[provider.id] !== "online" || !!providerBusy} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{providerBusy === provider.id ? "Switching…" : "Make active"}</button>}</div></article>; })}
            <p className="text-xs text-color_5">Test a provider first. You can only activate it after the connection check passes.</p>
            {providerMessage && <p role="status" className="rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-xs text-color_5">{providerMessage}</p>}
          </div>
  );
}
