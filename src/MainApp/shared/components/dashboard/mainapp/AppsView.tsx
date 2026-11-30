"use client";

// ============================================================================
// APPS VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import Link from "next/link";
import * as Icons from "lucide-react";
import type { MainAppDashboardViewProps } from "./types";

export function AppsView({ entries, settings, launchHref, updateApp }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-APPS-VIEW" className="grid gap-3 md:grid-cols-2">
            {entries.map(([id, app]) => { const enabled = settings[id]?.enabled ?? false; return <article key={id} data-component-id="SA-MAINAPP-APP-CARD" className="rounded-xl border border-color_3 bg-color_2/50 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{app.name}</h2><p className="mt-1 text-xs leading-5 text-color_5">{app.description}</p></div><span className={"shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold " + (enabled ? "border-emerald-500/30 text-emerald-600" : "border-color_3 text-color_5")}>{enabled ? "Enabled" : "Paused"}</span></div><div className="mt-4 flex items-center justify-between border-t border-color_3 pt-3"><span className="font-mono text-[10px] text-color_5">/{id}</span>{enabled ? <Link href={launchHref(id)} className="text-xs font-semibold text-color_6">Launch app <Icons.ArrowUpRight size={13} className="inline"/></Link> : <button onClick={() => void updateApp(id, { enabled: true })} className="text-xs font-semibold text-color_6">Enable app</button>}</div></article>; })}
          </div>
  );
}
