"use client";

// ============================================================================
// CONFIGURE APPS VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import Link from "next/link";
import * as Icons from "lucide-react";
import { DATABASE_PROVIDERS } from "@/shared/control-center/provider_registry";
import type { MainAppDashboardViewProps, DatabaseProvider } from "./types";

export function ConfigureAppsView({ entries, settings, activeDatabase, busy, availableDatabases, updateApp }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-CONFIGURE-APPS-VIEW" className="space-y-3">
            {entries.map(([id, app]) => { const setting = settings[id] ?? { enabled: app.enabled, database: activeDatabase, auth: "local_session" as const }; const isBusy = !!busy[id]; return <article key={id} data-component-id="SA-MAINAPP-APP-SETTINGS-CARD" className="rounded-xl border border-color_3 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{app.name}</h2><p className="mt-1 text-xs text-color_5">{app.description}</p></div><button type="button" role="switch" aria-checked={setting.enabled} disabled={isBusy} onClick={() => void updateApp(id, { enabled: !setting.enabled })} className={"relative h-7 w-12 shrink-0 rounded-full border transition disabled:opacity-50 " + (setting.enabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}><span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " + (setting.enabled ? "left-[25px]" : "left-0.5")}/></button></div><div className="mt-4 grid gap-3 border-t border-color_3 pt-3 sm:grid-cols-2"><label className="text-xs font-semibold text-color_5">Database<select value={setting.database} disabled={isBusy} onChange={(event) => void updateApp(id, { database: event.target.value as DatabaseProvider })} className="mt-1.5 block w-full rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-sm text-color_4">{availableDatabases.map((providerId) => <option key={providerId} value={providerId}>{DATABASE_PROVIDERS.find((provider) => provider.id === providerId)?.name ?? providerId}</option>)}</select></label><div className="text-xs font-semibold text-color_5">Authentication<div className="mt-1.5 rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-sm font-normal text-color_4">Local Auth · Active</div></div></div><div className="mt-3 flex justify-end"><Link href={"/control-center/apps/" + id} className="text-xs font-semibold text-color_6">App details <Icons.ArrowUpRight size={13} className="inline"/></Link></div></article>; })}
          </div>
  );
}
