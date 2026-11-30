"use client";

// ============================================================================
// MAINAPP DASHBOARD VIEWPORT
// Keeps the workspace sections out of the dashboard controller. The controller
// owns data and actions; this component renders the selected, labeled view.
// ============================================================================
import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import {
  Activity, ArrowRight, ArrowUpRight, Boxes, CheckCircle2, CirclePause,
  Component, Database, ShieldCheck,
} from "lucide-react";
import { DashboardStatCard } from "@/MainApp/ui";
import { DATABASE_PROVIDERS, AUTH_PROVIDERS } from "@/shared/control-center/provider_registry";
import DataManagerClient from "@/app/control-center/data-manager/DataManagerClient";
import DatabaseMigrationStudio from "@/app/control-center/database-migration/DatabaseMigrationStudio";

type DatabaseProvider = "local-json" | "appwrite" | "mongodb";
type MiniAppSetting = { enabled: boolean; database: DatabaseProvider; auth: "local_session" };
type Section = "overview" | "apps" | "configure-apps" | "database" | "auth" | "providers" | "data" | "migration" | "appearance" | "inspector";
type CheckState = "unknown" | "checking" | "online" | "offline";
type AppEntry = [string, { name: string; description: string; enabled: boolean }];
type Usage = Record<string, { bytes: number | null; note: string }>;

type Props = {
  section: Section;
  entries: AppEntry[];
  settings: Record<string, MiniAppSetting>;
  enabledCount: number;
  activeDatabase: DatabaseProvider;
  activeAuth: string;
  availableDatabases: DatabaseProvider[];
  databaseChecks: Record<string, CheckState>;
  authCheck: CheckState;
  databaseUsage: Usage | null;
  providerMessage: string;
  providerBusy: string;
  busy: Record<string, boolean>;
  isSuperAdmin?: boolean;
  componentInspectorEnabled: boolean;
  mode: string;
  theme: { name: string };
  themes: any[];
  notice: string;
  setSection: (section: Section) => void;
  launchHref: (id: string) => string;
  updateApp: (id: string, patch: Partial<MiniAppSetting>) => Promise<void>;
  setDatabaseUsage: Dispatch<SetStateAction<Usage | null>>;
  testDatabase: (id: string) => Promise<void>;
  activateDatabase: (id: DatabaseProvider) => Promise<void>;
  testAuth: () => Promise<void>;
  activateAuth: () => Promise<void>;
  setProviderMessage: Dispatch<SetStateAction<string>>;
  setProviderBusy: Dispatch<SetStateAction<string>>;
  setAvailableDatabases: Dispatch<SetStateAction<DatabaseProvider[]>>;
  toggleComponentInspector: () => void;
  toggleMode: () => void;
  setTheme: (name: string) => void;
};

function StateLabel({ state }: { state: CheckState }) {
  const label = state === "online" ? "Online" : state === "checking" ? "Checking" : state === "offline" ? "Offline" : "Not tested";
  return <span className={"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold " + (state === "online" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" : state === "checking" ? "border-blue-500/30 bg-blue-500/10 text-blue-600" : "border-color_3 bg-color_2 text-color_5")}>
    {state === "online" ? <CheckCircle2 size={12}/> : state === "checking" ? <Activity size={12} className="animate-spin"/> : <Activity size={12}/>}
    {label}
  </span>;
}


type ViewProps = Props & {
  activeDbName: string;
  activeAuthName: string;
  pausedCount: number;
};

function OverviewView({ entries, settings, enabledCount, activeDbName, activeAuthName, launchHref, setSection }: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-OVERVIEW-VIEW">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Installed apps", value: entries.length, icon: Boxes },
                { label: "Enabled apps", value: enabledCount, icon: CheckCircle2 },
                { label: "Paused apps", value: pausedCount, icon: CirclePause },
                { label: "Active database", value: activeDbName, icon: Database },
              ].map((item) => <DashboardStatCard key={item.label} {...item} />)}
            </div>
            <div className="mt-6 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-xl border border-color_3 p-5">
                <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Your apps</h2><p className="mt-1 text-xs text-color_5">Quick access to enabled mini-apps.</p></div><button type="button" onClick={() => setSection("apps")} className="text-xs font-semibold text-color_6">View all <ArrowRight size={13} className="inline"/></button></div>
                <div className="mt-4 divide-y divide-color_3">
                  {entries.filter(([id]) => settings[id]?.enabled ?? false).slice(0, 4).map(([id, app]) => <div key={id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{app.name}</p><p className="mt-0.5 line-clamp-1 text-xs text-color_5">{app.description}</p></div><Link href={launchHref(id)} className="shrink-0 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6">Open <ArrowUpRight size={12} className="inline"/></Link></div>)}
                  {enabledCount === 0 && <p className="py-5 text-sm text-color_5">No apps are enabled. Open Configure apps to turn one on.</p>}
                </div>
              </div>
              <div className="rounded-xl border border-color_3 p-5">
                <h2 className="font-semibold">Platform setup</h2><p className="mt-1 text-xs text-color_5">Your active service providers.</p>
                <div className="mt-4 space-y-3">
                  <button type="button" onClick={() => setSection("database")} className="flex w-full items-center justify-between rounded-lg bg-color_2 p-3 text-left"><span className="flex items-center gap-2 text-sm font-medium"><Database size={15} className="text-color_6"/>Database</span><span className="text-xs text-color_5">{activeDbName} <ArrowRight size={12} className="inline"/></span></button>
                  <button type="button" onClick={() => setSection("auth")} className="flex w-full items-center justify-between rounded-lg bg-color_2 p-3 text-left"><span className="flex items-center gap-2 text-sm font-medium"><ShieldCheck size={15} className="text-color_6"/>Authentication</span><span className="text-xs text-color_5">{activeAuthName} <ArrowRight size={12} className="inline"/></span></button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => setSection("configure-apps")} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white">Configure apps</button><button onClick={() => setSection("data")} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Manage data</button></div>
              </div>
            </div>
          </div>
  );
}

function AppsView({ entries, settings, launchHref, updateApp }: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-APPS-VIEW" className="grid gap-3 md:grid-cols-2">
            {entries.map(([id, app]) => { const enabled = settings[id]?.enabled ?? false; return <article key={id} data-component-id="SA-MAINAPP-APP-CARD" className="rounded-xl border border-color_3 bg-color_2/50 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{app.name}</h2><p className="mt-1 text-xs leading-5 text-color_5">{app.description}</p></div><span className={"shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold " + (enabled ? "border-emerald-500/30 text-emerald-600" : "border-color_3 text-color_5")}>{enabled ? "Enabled" : "Paused"}</span></div><div className="mt-4 flex items-center justify-between border-t border-color_3 pt-3"><span className="font-mono text-[10px] text-color_5">/{id}</span>{enabled ? <Link href={launchHref(id)} className="text-xs font-semibold text-color_6">Launch app <ArrowUpRight size={13} className="inline"/></Link> : <button onClick={() => void updateApp(id, { enabled: true })} className="text-xs font-semibold text-color_6">Enable app</button>}</div></article>; })}
          </div>
  );
}

function ConfigureAppsView({ entries, settings, activeDatabase, busy, availableDatabases, updateApp }: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-CONFIGURE-APPS-VIEW" className="space-y-3">
            {entries.map(([id, app]) => { const setting = settings[id] ?? { enabled: app.enabled, database: activeDatabase, auth: "local_session" as const }; const isBusy = !!busy[id]; return <article key={id} data-component-id="SA-MAINAPP-APP-SETTINGS-CARD" className="rounded-xl border border-color_3 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{app.name}</h2><p className="mt-1 text-xs text-color_5">{app.description}</p></div><button type="button" role="switch" aria-checked={setting.enabled} disabled={isBusy} onClick={() => void updateApp(id, { enabled: !setting.enabled })} className={"relative h-7 w-12 shrink-0 rounded-full border transition disabled:opacity-50 " + (setting.enabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}><span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " + (setting.enabled ? "left-[25px]" : "left-0.5")}/></button></div><div className="mt-4 grid gap-3 border-t border-color_3 pt-3 sm:grid-cols-2"><label className="text-xs font-semibold text-color_5">Database<select value={setting.database} disabled={isBusy} onChange={(event) => void updateApp(id, { database: event.target.value as DatabaseProvider })} className="mt-1.5 block w-full rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-sm text-color_4">{availableDatabases.map((providerId) => <option key={providerId} value={providerId}>{DATABASE_PROVIDERS.find((provider) => provider.id === providerId)?.name ?? providerId}</option>)}</select></label><div className="text-xs font-semibold text-color_5">Authentication<div className="mt-1.5 rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-sm font-normal text-color_4">Local Auth · Active</div></div></div><div className="mt-3 flex justify-end"><Link href={"/control-center/apps/" + id} className="text-xs font-semibold text-color_6">App details <ArrowUpRight size={13} className="inline"/></Link></div></article>; })}
          </div>
  );
}

function DatabaseView({ databaseUsage, setDatabaseUsage, activeDatabase, databaseChecks, testDatabase, activateDatabase, providerBusy, providerMessage }: ViewProps) {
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
            {DATABASE_PROVIDERS.filter((provider) => ["local-json", "appwrite", "mongodb"].includes(provider.id)).map((provider) => { const active = activeDatabase === provider.id; const state = databaseChecks[provider.id] ?? "unknown"; return <article key={provider.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-color_3 bg-color_2/40 p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_2 text-color_6"><Database size={18}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{provider.name}</h2>{active && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600">Active</span>}</div><div className="mt-2"><StateLabel state={state}/></div></div><div className="flex items-center gap-2"><button type="button" onClick={() => void testDatabase(provider.id)} disabled={state === "checking"} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6 disabled:opacity-50">{state === "checking" ? "Testing…" : "Test connection"}</button>{!active && <button type="button" onClick={() => void activateDatabase(provider.id as DatabaseProvider)} disabled={databaseChecks[provider.id] !== "online" || !!providerBusy} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{providerBusy === provider.id ? "Switching…" : "Make active"}</button>}</div></article>; })}
            <p className="text-xs text-color_5">Test a provider first. You can only activate it after the connection check passes.</p>
            {providerMessage && <p role="status" className="rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-xs text-color_5">{providerMessage}</p>}
          </div>
  );
}

function AuthenticationView({ activeAuth, authCheck, testAuth, activateAuth, providerBusy, providerMessage }: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-AUTH-VIEW" className="max-w-2xl rounded-xl border border-color_3 bg-color_2/40 p-4"><div className="flex flex-wrap items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_2 text-color_6"><ShieldCheck size={18}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">Local Auth</h2>{activeAuth === "local_session" && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600">Active</span>}</div><div className="mt-2"><StateLabel state={authCheck}/></div></div><button type="button" onClick={() => void testAuth()} disabled={authCheck === "checking"} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6 disabled:opacity-50">{authCheck === "checking" ? "Testing…" : "Test connection"}</button></div><div className="mt-4 flex justify-end border-t border-color_3 pt-3"><button type="button" onClick={() => void activateAuth()} disabled={activeAuth === "local_session" || !!providerBusy} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{providerBusy === "auth" ? "Switching…" : "Make active"}</button></div>{providerMessage && <p role="status" className="mt-3 rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs text-color_5">{providerMessage}</p>}<p className="mt-3 text-xs text-color_5">OAuth is listed as a future adapter and is not available to activate yet.</p></div>
  );
}

function DataManagerView(_props: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATA-MANAGER-VIEW"><DataManagerClient/></div>
  );
}

function MigrationView(_props: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-DATABASE-MIGRATION-VIEW"><DatabaseMigrationStudio/></div>
  );
}

function ProviderManagerView({ availableDatabases, activeDatabase, isSuperAdmin, providerBusy, settings, setProviderBusy, setProviderMessage, setAvailableDatabases, setSection, providerMessage, activeAuth }: ViewProps) {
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

function ComponentInspectorView({ isSuperAdmin, componentInspectorEnabled, toggleComponentInspector }: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-COMPONENT-INSPECTOR-VIEW" className="max-w-3xl space-y-5">
            <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2"><Component size={18} className="text-color_6"/><h2 className="text-base font-bold">Component X-Ray</h2></div>
                  <p className="mt-2 text-sm leading-6 text-color_5">Hover over buttons, cards, panels, and other interface parts. The overlay shows the nearest named React component. Use Alt + click to copy its name and source path when available.</p>
                </div>
                <button type="button" role="switch" aria-checked={componentInspectorEnabled} onClick={toggleComponentInspector}
                  className={"relative h-8 w-14 shrink-0 rounded-full border transition " + (componentInspectorEnabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}
                  aria-label="Toggle component inspector">
                  <span className={"absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all " + (componentInspectorEnabled ? "left-[30px]" : "left-1")}/>
                </button>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-color_3 pt-4">
                <span className={"rounded-full px-3 py-1.5 text-xs font-semibold " + (componentInspectorEnabled ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{componentInspectorEnabled ? "Inspector is ON" : "Inspector is OFF"}</span>
                <span className="text-xs text-color_5">Saved in this browser · Works across app routes</span>
              </div>
            </section>
            <section className="rounded-xl border border-color_3 p-5">
              <h3 className="text-sm font-semibold">How to use it</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-color_5">
                <li>Turn the switch ON.</li>
                <li>Move your pointer over an interface element to see its component name.</li>
                <li>Hold Alt and click to copy the component name. If a source path is available, it is copied too.</li>
              </ol>
              <p className="mt-3 text-xs leading-5 text-color_5">React does not provide source paths in every build. Add data-component and data-source attributes to important wrappers when you need an exact file path.</p>
            </section>
          </div>
  );
}

function AppearanceView({ mode, toggleMode, theme, themes, setTheme }: ViewProps) {
  return (
    <div data-component-id="SA-MAINAPP-APPEARANCE-VIEW" className="max-w-3xl space-y-5"><div className="rounded-xl border border-color_3 p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Color mode</h2><p className="mt-1 text-xs text-color_5">Switch between light and dark mode.</p></div><button type="button" onClick={toggleMode} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Use {mode === "dark" ? "light" : "dark"} mode</button></div></div><div className="rounded-xl border border-color_3 p-4"><h2 className="font-semibold">Theme</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{themes.map((item) => <button key={item.name} type="button" onClick={() => setTheme(item.name)} className={"rounded-lg border p-3 text-left text-xs font-semibold " + (theme.name === item.name ? "border-color_6 bg-color_6/10" : "border-color_3 hover:border-color_6")}>{item.name}{theme.name === item.name && <span className="ml-2 text-color_6">Current</span>}<span className="mt-2 flex gap-1">{Object.values(item[mode]).slice(0, 5).map((color, index) => <i key={index} className="h-3 w-6 rounded-full border border-black/10" style={{ backgroundColor: color }}/>)}</span></button>)}</div></div></div>
  );
}

export function MainAppDashboardViewport(props: Props) {
  const { section, activeDatabase, activeAuth, entries, enabledCount, isSuperAdmin,
    databaseUsage, setDatabaseUsage, databaseChecks, testDatabase, activateDatabase,
    providerBusy, providerMessage, authCheck, testAuth, activateAuth, availableDatabases,
    settings, setProviderBusy, setProviderMessage, setAvailableDatabases, setSection,
    componentInspectorEnabled, toggleComponentInspector, mode, toggleMode, theme, themes,
    setTheme, notice } = props;
  const activeDbName = DATABASE_PROVIDERS.find((item) => item.id === activeDatabase)?.name ?? activeDatabase;
  const activeAuthName = AUTH_PROVIDERS.find((item) => item.id === activeAuth)?.name ?? activeAuth;
  const pausedCount = entries.length - enabledCount;
  const viewProps: ViewProps = { ...props, activeDbName, activeAuthName, pausedCount };

  return (
    <>
      {section === "overview" && <OverviewView {...viewProps} />}
      {section === "apps" && <AppsView {...viewProps} />}
      {section === "configure-apps" && <ConfigureAppsView {...viewProps} />}
      {section === "database" && <DatabaseView {...viewProps} />}
      {section === "auth" && <AuthenticationView {...viewProps} />}
      {section === "data" && <DataManagerView {...viewProps} />}
      {section === "migration" && isSuperAdmin && <MigrationView {...viewProps} />}
      {section === "providers" && <ProviderManagerView {...viewProps} />}
      {section === "inspector" && isSuperAdmin && <ComponentInspectorView {...viewProps} />}
      {section === "appearance" && <AppearanceView {...viewProps} />}
      {notice && <p role="status" className="mt-5 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs text-color_5">{notice}</p>}
    </>
  );
}
