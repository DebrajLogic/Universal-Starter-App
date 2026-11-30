"use client";

// ============================================================================
// PROVIDER MANAGER VIEW
// One focused view from the MainApp dashboard.
// ============================================================================
import * as Icons from "lucide-react";
import { DATABASE_PROVIDERS, AUTH_PROVIDERS } from "@/shared/control-center/provider_registry";
import { setDatabaseProviderAvailability } from "@/MainApp/data/provider.actions";
import type { MainAppDashboardViewProps, DatabaseProvider } from "./types";

export function ProviderManagerView({ availableDatabases, activeDatabase, isSuperAdmin, providerBusy, settings, setProviderBusy, setProviderMessage, setAvailableDatabases, setSection, providerMessage, activeAuth }: MainAppDashboardViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-PROVIDER-MANAGER-VIEW" className="space-y-5">
            <section className="rounded-xl border border-color_3 bg-color_2/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="font-semibold">Database providers</h2><p className="mt-1 text-xs text-color_5">Super Admin controls availability. Admins can select from the providers that remain enabled.</p></div>
                <button type="button" onClick={() => setSection("database")} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Connection tests</button>
              </div>
              <div className="mt-4 space-y-2">
                {DATABASE_PROVIDERS.filter((provider) => ["local-json", "appwrite", "mongodb"].includes(provider.id)).map((provider) => {
                  const id = provider.id as DatabaseProvider;
                  const enabled = availableDatabases.includes(id);
                  const isActive = activeDatabase === id;
                  return <article key={id} data-component-id="SA-MAINAPP-DATABASE-PROVIDER-CARD" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-color_3 bg-color_1 p-3">
                    <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold">{provider.name}</h3>{isActive && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600">MainApp active</span>}</div><p className="mt-1 text-xs text-color_5">{provider.detail}</p></div>
                    <div className="flex items-center gap-2">
                      <span className={"rounded-full px-2 py-1 text-[10px] font-semibold " + (enabled ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{enabled ? "Available" : "Disabled"}</span>
                      {isSuperAdmin && <button type="button" role="switch" aria-checked={enabled} disabled={!!providerBusy || (enabled && (isActive || Object.values(settings).some((setting) => setting.database === id)))} onClick={async () => {
                        setProviderBusy("availability:" + id);
                        setProviderMessage("");
                        try {
                          const result = await setDatabaseProviderAvailability(id, !enabled);
                          if (!result.ok) throw new Error(result.error);
                          setAvailableDatabases(result.availableDatabases);
                          setProviderMessage(provider.name + (enabled ? " is now disabled." : " is now available."));
                        } catch (error) {
                          setProviderMessage(error instanceof Error ? error.message : "Could not update provider availability.");
                        } finally { setProviderBusy(""); }
                      }} className={"relative h-7 w-12 rounded-full border transition disabled:cursor-not-allowed disabled:opacity-40 " + (enabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")} aria-label={"Toggle " + provider.name + " availability"}>
                        <span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " + (enabled ? "left-[25px]" : "left-0.5")}/>
                      </button>}
                    </div>
                  </article>;
                })}
              </div>
            </section>
            <section className="rounded-xl border border-color_3 bg-color_2/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Authentication providers</h2><p className="mt-1 text-xs text-color_5">Local Auth is the only active adapter today. OAuth stays unavailable until its adapter and credentials are ready.</p></div><button type="button" onClick={() => setSection("auth")} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Authentication settings</button></div>
              <div className="mt-4 space-y-2">
                {AUTH_PROVIDERS.map((provider) => <div key={provider.id} data-component-id="SA-MAINAPP-AUTH-PROVIDER-CARD" className="flex items-center justify-between gap-3 rounded-lg border border-color_3 bg-color_1 p-3"><div><p className="text-sm font-semibold">{provider.name}</p><p className="mt-1 text-xs text-color_5">{provider.detail}</p></div><span className={"rounded-full px-2 py-1 text-[10px] font-semibold " + (provider.id === activeAuth ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{provider.id === activeAuth ? "Active" : provider.readiness === "setup" ? "Not configured" : "Unavailable"}</span></div>)}
              </div>
            </section>
            <section className="rounded-xl border border-color_3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Mini-app provider assignments</h2><p className="mt-1 text-xs text-color_5">Each mini-app can use its own enabled database.</p></div><button type="button" onClick={() => setSection("configure-apps")} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white">Configure mini-apps</button></div>
            </section>
            {providerMessage && <p role="status" className="rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-xs text-color_5">{providerMessage}</p>}
          </div>
  );
}
