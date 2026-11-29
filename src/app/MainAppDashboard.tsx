'use client';

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowRight, ArrowUpRight, Boxes, CheckCircle2, CirclePause,
  Database, LayoutDashboard, LockKeyhole, Palette, RefreshCw,
  ShieldCheck, SlidersHorizontal, Store, HardDrive,
} from "lucide-react";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import { DATABASE_PROVIDERS, AUTH_PROVIDERS } from "@/shared/control-center/provider_registry";
import {
  getActiveProviderSettings, updateMiniAppRuntimeSettings,
  selectMainAppDatabase, selectMainAppAuth,
} from "@/MainApp/data/provider.actions";
import { auth } from "@/AUTH";
import { useThemeMode } from "@/shared/themes/ThemeProvider";
import DataManagerClient from "@/app/control-center/data-manager/DataManagerClient";
import DatabaseMigrationStudio from "@/app/control-center/database-migration/DatabaseMigrationStudio";

type DatabaseProvider = "local-json" | "appwrite" | "mongodb";
type MiniAppSetting = { enabled: boolean; database: DatabaseProvider; auth: "local_session" };
type Section = "overview" | "apps" | "configure-apps" | "database" | "auth" | "data" | "migration" | "appearance";
type CheckState = "unknown" | "checking" | "online" | "offline";

const NAV: { id: Section; label: string; group: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", group: "Workspace", icon: LayoutDashboard },
  { id: "apps", label: "All apps", group: "Workspace", icon: Boxes },
  { id: "configure-apps", label: "Configure apps", group: "Workspace", icon: SlidersHorizontal },
  { id: "database", label: "Database", group: "Platform", icon: Database },
  { id: "auth", label: "Authentication", group: "Platform", icon: LockKeyhole },
  { id: "data", label: "Data manager", group: "Platform", icon: HardDrive },
  { id: "migration", label: "Database migration", group: "Platform", icon: RefreshCw },
  { id: "appearance", label: "Appearance", group: "Personalize", icon: Palette },
];

function StateLabel({ state }: { state: CheckState }) {
  const label = state === "online" ? "Online" : state === "checking" ? "Checking" : state === "offline" ? "Offline" : "Not tested";
  return <span className={"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold " + (state === "online" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" : state === "checking" ? "border-blue-500/30 bg-blue-500/10 text-blue-600" : "border-color_3 bg-color_2 text-color_5")}>
    {state === "online" ? <CheckCircle2 size={12}/> : state === "checking" ? <RefreshCw size={12} className="animate-spin"/> : <Activity size={12}/>}
    {label}
  </span>;
}

export function MainAppDashboard({ initialSettings, isSuperAdmin = false }: {
  initialSettings: Record<string, MiniAppSetting>;
  isSuperAdmin?: boolean;
}) {
  const [section, setSection] = useState<Section>("overview");
  const [settings, setSettings] = useState(initialSettings);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");
  const [activeDatabase, setActiveDatabase] = useState<DatabaseProvider>("local-json");
  const [activeAuth, setActiveAuth] = useState("local_session");
  const [databaseChecks, setDatabaseChecks] = useState<Record<string, CheckState>>({});
  const [authCheck, setAuthCheck] = useState<CheckState>("unknown");
  const [providerMessage, setProviderMessage] = useState("");
  const [providerBusy, setProviderBusy] = useState("");
  const [databaseUsage, setDatabaseUsage] = useState<Record<string, { bytes: number | null; note: string }> | null>(null);
  const { mode, toggleMode, theme, setTheme, themes } = useThemeMode();

  useEffect(() => { setSettings(initialSettings); }, [initialSettings]);

  useEffect(() => {
    let alive = true;
    fetch("/api/control-center/database-usage", { cache: "no-store" })
      .then((response) => response.json())
      .then((result) => { if (alive && result.ok) setDatabaseUsage(result.usage); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    void getActiveProviderSettings().then((result) => {
      if (!alive || ("ok" in result && result.ok === false)) return;
      setActiveDatabase(result.database);
      setActiveAuth(result.auth);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  const entries = Object.entries(MINI_APP_SWITCHES);
  const enabledCount = entries.filter(([id]) => settings[id]?.enabled ?? false).length;
  const pausedCount = entries.length - enabledCount;
  const activeDbName = DATABASE_PROVIDERS.find((item) => item.id === activeDatabase)?.name ?? activeDatabase;
  const activeAuthName = AUTH_PROVIDERS.find((item) => item.id === activeAuth)?.name ?? activeAuth;
  const groupedNav = useMemo(() => ["Workspace", "Platform", "Personalize"].map((group) => ({
    group, items: NAV.filter((item) => item.group === group && (item.id !== "migration" || isSuperAdmin)),
  })), [isSuperAdmin]);

  function announceSettingsChange() {
    window.dispatchEvent(new Event("usa-mini-app-settings-change"));
    try { window.localStorage.setItem("usa-mini-app-settings-updated", String(Date.now())); } catch { /* storage may be blocked */ }
  }

  async function updateApp(appId: string, patch: Partial<MiniAppSetting>) {
    setBusy((current) => ({ ...current, [appId]: true }));
    setNotice("");
    try {
      const result = await updateMiniAppRuntimeSettings(appId, patch);
      if (!result.ok) throw new Error(result.error);
      setSettings((current) => ({ ...current, [appId]: result.settings }));
      announceSettingsChange();
      setNotice(MINI_APP_SWITCHES[appId].name + " settings saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update this mini-app.");
    } finally {
      setBusy((current) => ({ ...current, [appId]: false }));
    }
  }

  async function testDatabase(providerId: string) {
    setDatabaseChecks((current) => ({ ...current, [providerId]: "checking" }));
    setProviderMessage("");
    try {
      if (providerId === "local-json" && activeDatabase === "local-json") {
        const response = await fetch("/api/control-center/database-crud-test", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ probe: "MainApp dashboard test " + Date.now() }),
        });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || "Database test failed.");
      } else {
        const response = await fetch("/api/control-center/database-health?provider=" + encodeURIComponent(providerId), { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || "Connection test failed.");
      }
      setDatabaseChecks((current) => ({ ...current, [providerId]: "online" }));
      setProviderMessage(DATABASE_PROVIDERS.find((item) => item.id === providerId)?.name + " connection test passed.");
    } catch (error) {
      setDatabaseChecks((current) => ({ ...current, [providerId]: "offline" }));
      setProviderMessage(error instanceof Error ? error.message : "Connection test failed.");
    }
  }

  async function activateDatabase(providerId: DatabaseProvider) {
    setProviderBusy(providerId);
    setProviderMessage("");
    try {
      const result = await selectMainAppDatabase(providerId);
      if ("ok" in result && result.ok === false) throw new Error(result.error);
      setActiveDatabase(result.database);
      setProviderMessage(DATABASE_PROVIDERS.find((item) => item.id === providerId)?.name + " is now active.");
    } catch (error) {
      setProviderMessage(error instanceof Error ? error.message : "Could not change the database.");
    } finally {
      setProviderBusy("");
    }
  }

  async function testAuth() {
    setAuthCheck("checking");
    setProviderMessage("");
    try {
      await auth.getCurrentUser();
      setAuthCheck("online");
      setProviderMessage("Local Auth connection test passed.");
    } catch (error) {
      setAuthCheck("offline");
      setProviderMessage(error instanceof Error ? error.message : "Auth check failed.");
    }
  }

  async function activateAuth() {
    setProviderBusy("auth");
    setProviderMessage("");
    try {
      const result = await selectMainAppAuth("local_session");
      if ("ok" in result && result.ok === false) throw new Error(result.error);
      setActiveAuth("local_session");
      setProviderMessage("Local Auth is now active.");
    } catch (error) {
      setProviderMessage(error instanceof Error ? error.message : "Could not change authentication.");
    } finally {
      setProviderBusy("");
    }
  }

  function launchHref(id: string) { return id === "content_library" ? "/content_library" : "/" + id; }

  const pageHeading: Record<Section, { title: string; description: string }> = {
    overview: { title: "Overview", description: "Your platform at a glance. See what is running and jump into the work that matters." },
    apps: { title: "All apps", description: "Browse every mini-app installed in your workspace." },
    "configure-apps": { title: "Configure apps", description: "Control which apps are live and choose their runtime providers." },
    database: { title: "Database", description: "Test a connection before switching the database used by MainApp." },
    auth: { title: "Authentication", description: "Check the sign-in provider used across your platform." },
    data: { title: "Data manager", description: "Review browser data and move selected records into a server database." },
    migration: { title: "Database migration", description: "Move or copy records between supported database adapters." },
    appearance: { title: "Appearance", description: "Set the theme and color mode for your workspace." },
  };

  return (
    <section className="mt-7 overflow-hidden rounded-2xl border border-color_3 bg-color_1 shadow-sm">
      <div className="grid min-h-[760px] lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="border-b border-color_3 bg-color_2/70 p-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-4">
          <div className="flex items-center gap-3 px-2 py-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6 text-white"><Store size={19}/></span>
            <div className="min-w-0"><p className="truncate text-sm font-bold">MainApp</p><p className="text-[11px] text-color_5">Control workspace</p></div>
          </div>
          <nav aria-label="MainApp sections" className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-5 lg:overflow-visible">
            {groupedNav.map(({ group, items }) => <div key={group} className="shrink-0 lg:shrink">
              <p className="hidden px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-color_5 lg:block">{group}</p>
              <div className="flex gap-1 lg:block lg:space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const selected = section === item.id;
                  return <button key={item.id} type="button" onClick={() => { setSection(item.id); setNotice(""); setProviderMessage(""); }}
                    aria-current={selected ? "page" : undefined}
                    className={"flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition lg:w-full " + (selected ? "bg-color_6 text-white shadow-sm" : "text-color_5 hover:bg-color_3 hover:text-color_4")}>
                    <Icon size={16}/><span>{item.label}</span>
                  </button>;
                })}
              </div>
            </div>)}
          </nav>
          <div className="mt-5 hidden rounded-xl border border-color_3 bg-color_1 p-3 lg:block">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-color_5">Current setup</p>
            <p className="mt-2 flex items-center gap-2 text-xs font-semibold"><Database size={13} className="text-color_6"/>{activeDbName}</p>
            <p className="mt-1 flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={13} className="text-color_6"/>{activeAuthName}</p>
          </div>
        </aside>

        <div className="min-w-0 p-4 sm:p-6 lg:p-8">
          <header className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-color_3 pb-5">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_6">MainApp control panel</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">{pageHeading[section].title}</h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">{pageHeading[section].description}</p>
            </div>
            <span className="rounded-full border border-color_3 bg-color_2 px-3 py-1.5 text-[11px] font-medium text-color_5">Admin workspace</span>
          </header>

          {section === "overview" && <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Installed apps", value: entries.length, icon: Boxes },
                { label: "Enabled apps", value: enabledCount, icon: CheckCircle2 },
                { label: "Paused apps", value: pausedCount, icon: CirclePause },
                { label: "Active database", value: activeDbName, icon: Database },
              ].map((item) => { const Icon = item.icon; return <div key={item.label} className="rounded-xl border border-color_3 bg-color_2 p-4"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-color_1 text-color_6"><Icon size={16}/></span><p className="mt-3 text-xs text-color_5">{item.label}</p><p className="mt-1 text-xl font-bold">{item.value}</p></div>; })}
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
          </>}

          {section === "apps" && <div className="grid gap-3 md:grid-cols-2">
            {entries.map(([id, app]) => { const enabled = settings[id]?.enabled ?? false; return <article key={id} className="rounded-xl border border-color_3 bg-color_2/50 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{app.name}</h2><p className="mt-1 text-xs leading-5 text-color_5">{app.description}</p></div><span className={"shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold " + (enabled ? "border-emerald-500/30 text-emerald-600" : "border-color_3 text-color_5")}>{enabled ? "Enabled" : "Paused"}</span></div><div className="mt-4 flex items-center justify-between border-t border-color_3 pt-3"><span className="font-mono text-[10px] text-color_5">/{id}</span>{enabled ? <Link href={launchHref(id)} className="text-xs font-semibold text-color_6">Launch app <ArrowUpRight size={13} className="inline"/></Link> : <button onClick={() => void updateApp(id, { enabled: true })} className="text-xs font-semibold text-color_6">Enable app</button>}</div></article>; })}
          </div>}

          {section === "configure-apps" && <div className="space-y-3">
            {entries.map(([id, app]) => { const setting = settings[id] ?? { enabled: app.enabled, database: activeDatabase, auth: "local_session" as const }; const isBusy = !!busy[id]; return <article key={id} className="rounded-xl border border-color_3 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{app.name}</h2><p className="mt-1 text-xs text-color_5">{app.description}</p></div><button type="button" role="switch" aria-checked={setting.enabled} disabled={isBusy} onClick={() => void updateApp(id, { enabled: !setting.enabled })} className={"relative h-7 w-12 shrink-0 rounded-full border transition disabled:opacity-50 " + (setting.enabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}><span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " + (setting.enabled ? "left-[25px]" : "left-0.5")}/></button></div><div className="mt-4 grid gap-3 border-t border-color_3 pt-3 sm:grid-cols-2"><label className="text-xs font-semibold text-color_5">Database<select value={setting.database} disabled={isBusy} onChange={(event) => void updateApp(id, { database: event.target.value as DatabaseProvider })} className="mt-1.5 block w-full rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-sm text-color_4"><option value="local-json">Local JSON</option><option value="appwrite">Appwrite</option><option value="mongodb">MongoDB</option></select></label><div className="text-xs font-semibold text-color_5">Authentication<div className="mt-1.5 rounded-lg border border-color_3 bg-color_2 px-3 py-2.5 text-sm font-normal text-color_4">Local Auth · Active</div></div></div><div className="mt-3 flex justify-end"><Link href={"/control-center/apps/" + id} className="text-xs font-semibold text-color_6">App details <ArrowUpRight size={13} className="inline"/></Link></div></article>; })}
          </div>}

          {section === "database" && <div className="space-y-3">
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
          </div>}

          {section === "auth" && <div className="max-w-2xl rounded-xl border border-color_3 bg-color_2/40 p-4"><div className="flex flex-wrap items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_2 text-color_6"><ShieldCheck size={18}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">Local Auth</h2>{activeAuth === "local_session" && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-600">Active</span>}</div><div className="mt-2"><StateLabel state={authCheck}/></div></div><button type="button" onClick={() => void testAuth()} disabled={authCheck === "checking"} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:border-color_6 disabled:opacity-50">{authCheck === "checking" ? "Testing…" : "Test connection"}</button></div><div className="mt-4 flex justify-end border-t border-color_3 pt-3"><button type="button" onClick={() => void activateAuth()} disabled={activeAuth === "local_session" || !!providerBusy} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{providerBusy === "auth" ? "Switching…" : "Make active"}</button></div>{providerMessage && <p role="status" className="mt-3 rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs text-color_5">{providerMessage}</p>}<p className="mt-3 text-xs text-color_5">OAuth is listed as a future adapter and is not available to activate yet.</p></div>}

          {section === "data" && <DataManagerClient/>}
          {section === "migration" && isSuperAdmin && <DatabaseMigrationStudio/>}

          {section === "appearance" && <div className="max-w-3xl space-y-5"><div className="rounded-xl border border-color_3 p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Color mode</h2><p className="mt-1 text-xs text-color_5">Switch between light and dark mode.</p></div><button type="button" onClick={toggleMode} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Use {mode === "dark" ? "light" : "dark"} mode</button></div></div><div className="rounded-xl border border-color_3 p-4"><h2 className="font-semibold">Theme</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{themes.map((item) => <button key={item.name} type="button" onClick={() => setTheme(item.name)} className={"rounded-lg border p-3 text-left text-xs font-semibold " + (theme.name === item.name ? "border-color_6 bg-color_6/10" : "border-color_3 hover:border-color_6")}>{item.name}{theme.name === item.name && <span className="ml-2 text-color_6">Current</span>}<span className="mt-2 flex gap-1">{Object.values(item[mode]).slice(0, 5).map((color, index) => <i key={index} className="h-3 w-6 rounded-full border border-black/10" style={{ backgroundColor: color }}/>)}</span></button>)}</div></div></div>}

          {notice && <p role="status" className="mt-5 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs text-color_5">{notice}</p>}
        </div>
      </div>
    </section>
  );
}
