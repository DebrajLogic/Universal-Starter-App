"use client";

// ============================================================================
// OVERVIEW VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import Link from "next/link";
import * as Icons from "lucide-react";
import { DashboardStatCard } from "@/MainApp/ui";
import type { MainAppDashboardViewProps } from "./types";

export export function OverviewView({ entries, settings, enabledCount, activeDbName, activeAuthName, pausedCount, launchHref, setSection }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-OVERVIEW-VIEW">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Installed apps", value: entries.length, icon: Icons.Boxes },
                { label: "Enabled apps", value: enabledCount, icon: Icons.CheckCircle2 },
                { label: "Paused apps", value: pausedCount, icon: Icons.CirclePause },
                { label: "Active database", value: activeDbName, icon: Icons.Database },
              ].map((item) => <DashboardStatCard key={item.label} {...item} />)}
            </div>
            <div className="mt-6 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-xl border border-color_3 p-5">
                <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Your apps</h2><p className="mt-1 text-xs text-color_5">Quick access to enabled mini-apps.</p></div><button type="button" onClick={() => setSection("apps")} className="text-xs font-semibold text-color_6">View all <Icons.ArrowRight size={13} className="inline"/></button></div>
                <div className="mt-4 divide-y divide-color_3">
                  {entries.filter(([id]) => settings[id]?.enabled ?? false).slice(0, 4).map(([id, app]) => <div key={id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{app.name}</p><p className="mt-0.5 line-clamp-1 text-xs text-color_5">{app.description}</p></div><Link href={launchHref(id)} className="shrink-0 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6">Open <Icons.ArrowUpRight size={12} className="inline"/></Link></div>)}
                  {enabledCount === 0 && <p className="py-5 text-sm text-color_5">No apps are enabled. Open Configure apps to turn one on.</p>}
                </div>
              </div>
              <div className="rounded-xl border border-color_3 p-5">
                <h2 className="font-semibold">Platform setup</h2><p className="mt-1 text-xs text-color_5">Your active service providers.</p>
                <div className="mt-4 space-y-3">
                  <button type="button" onClick={() => setSection("database")} className="flex w-full items-center justify-between rounded-lg bg-color_2 p-3 text-left"><span className="flex items-center gap-2 text-sm font-medium"><Icons.Database size={15} className="text-color_6"/>Database</span><span className="text-xs text-color_5">{activeDbName} <Icons.ArrowRight size={12} className="inline"/></span></button>
                  <button type="button" onClick={() => setSection("auth")} className="flex w-full items-center justify-between rounded-lg bg-color_2 p-3 text-left"><span className="flex items-center gap-2 text-sm font-medium"><Icons.ShieldCheck size={15} className="text-color_6"/>Authentication</span><span className="text-xs text-color_5">{activeAuthName} <Icons.ArrowRight size={12} className="inline"/></span></button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => setSection("configure-apps")} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white">Configure apps</button><button onClick={() => setSection("data")} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Manage data</button></div>
              </div>
            </div>
          </div>
  );
}
