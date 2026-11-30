'use client';

import { useEffect, useMemo, useState } from "react";
import {
  Boxes, Component, Database, LayoutDashboard, LockKeyhole, Palette, RefreshCw,
  ShieldCheck, SlidersHorizontal, HardDrive,
} from "lucide-react";
import { DashboardShell } from "@/MainApp/ui";
import { MainAppDashboardViewport } from "./MainAppDashboardViewport";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import { DATABASE_PROVIDERS, AUTH_PROVIDERS } from "@/shared/control-center/provider_registry";
import {
  getActiveProviderSettings, updateMiniAppRuntimeSettings,
  selectMainAppDatabase, selectMainAppAuth, setDatabaseProviderAvailability,
} from "@/MainApp/data/provider.actions";
import { auth } from "@/AUTH";
import { useThemeMode } from "@/shared/themes/ThemeProvider";

type DatabaseProvider = "local-json" | "appwrite" | "mongodb";
type MiniAppSetting = { enabled: boolean; database: DatabaseProvider; auth: "local_session" };
type Section = "overview" | "apps" | "configure-apps" | "database" | "auth" | "providers" | "data" | "migration" | "appearance" | "inspector";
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
  { id: "providers", label: "Provider Manager", group: "Developer", icon: Database },
  { id: "inspector", label: "Component Inspector", group: "Developer", icon: Component },
];

function StateLabel({ state }: { state: CheckState }) {
  const label = state === "online" ? "Online" : state === "checking" ? "Checking" : state === "offline" ? "Offline" : "Not tested";
  return <span className={"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold " + (state === "online" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" : state === "checking" ? "border-blue-500/30 bg-blue-500/10 text-blue-600" : "border-color_3 bg-color_2 text-color_5")}>
    {state === "online" ? <CheckCircle2 size={12}/> : state === "checking" ? <RefreshCw size={12} className="animate-spin"/> : <Activity size={12}/>}
    {label}
  </span>;
}

export function MainAppDashboard({ initialSettings, isSuperAdmin }: {
  initialSettings: Record<string, MiniAppSetting>;
  isSuperAdmin?: boolean;
}) {
  const [section, setSection] = useState<Section>("overview");
  const [settings, setSettings] = useState(initialSettings);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");
  const [activeDatabase, setActiveDatabase] = useState<DatabaseProvider>("local-json");
  const [activeAuth, setActiveAuth] = useState("local_session");
  const [availableDatabases, setAvailableDatabases] = useState<DatabaseProvider[]>(["local-json", "appwrite", "mongodb"]);
  const [databaseChecks, setDatabaseChecks] = useState<Record<string, CheckState>>({});
  const [authCheck, setAuthCheck] = useState<CheckState>("unknown");
  const [providerMessage, setProviderMessage] = useState("");
  const [providerBusy, setProviderBusy] = useState("");
  const [databaseUsage, setDatabaseUsage] = useState<Record<string, { bytes: number | null; note: string }> | null>(null);
  const [componentInspectorEnabled, setComponentInspectorEnabled] = useState(false);
  const { mode, toggleMode, theme, setTheme, themes } = useThemeMode();

  useEffect(() => { setSettings(initialSettings); }, [initialSettings]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    const syncInspector = () => {
      try { setComponentInspectorEnabled(window.localStorage.getItem("mainapp_component_inspector") === "true"); }
      catch { setComponentInspectorEnabled(false); }
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === "mainapp_component_inspector") syncInspector();
    };
    syncInspector();
    window.addEventListener("mainapp-component-inspector-change", syncInspector);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("mainapp-component-inspector-change", syncInspector);
      window.removeEventListener("storage", handleStorage);
    };
  }, [isSuperAdmin]);

  function toggleComponentInspector() {
    const next = !componentInspectorEnabled;
    try {
      window.localStorage.setItem("mainapp_component_inspector", next ? "true" : "false");
    } catch {
      setNotice("Browser storage is blocked. The inspector setting could not be saved.");
      return;
    }
    setComponentInspectorEnabled(next);
    window.dispatchEvent(new Event("mainapp-component-inspector-change"));
  }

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
      if (Array.isArray(result.availableDatabases)) setAvailableDatabases(result.availableDatabases);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  const entries = Object.entries(MINI_APP_SWITCHES);
  const enabledCount = entries.filter(([id]) => settings[id]?.enabled ?? false).length;
  const pausedCount = entries.length - enabledCount;
  const activeDbName = DATABASE_PROVIDERS.find((item) => item.id === activeDatabase)?.name ?? activeDatabase;
  const activeAuthName = AUTH_PROVIDERS.find((item) => item.id === activeAuth)?.name ?? activeAuth;
  const groupedNav = useMemo(() => ["Workspace", "Platform", "Personalize", "Developer"].map((group) => ({
    group, items: NAV.filter((item) => item.group === group && (item.id !== "migration" || isSuperAdmin) && (item.id !== "inspector" || isSuperAdmin)),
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
    inspector: { title: "Component Inspector", description: "Point at any part of the app to reveal its React component name." },
    providers: { title: "Provider Manager", description: "Control which database providers are available and choose providers for each mini-app." },
  };

  return (
    <DashboardShell
      heightMode="parent"
      isSuperAdmin={isSuperAdmin}
      wrapperClassName="mt-0"
      brandName="MainApp"
      brandSubtitle="Control workspace"
      brandIcon={LayoutDashboard}
      eyebrow="MainApp control panel"
      title={pageHeading[section].title}
      description={pageHeading[section].description}
      roleLabel="Admin workspace"
      navGroups={groupedNav.map(({ group, items }) => ({ label: group, items }))}
      activeItemId={section}
      onNavigate={(id) => { setSection(id as Section); setNotice(""); setProviderMessage(""); }}
      sidebarStatus={
        <>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-color_5">Current setup</p>
          <p className="mt-2 flex items-center gap-2 text-xs font-semibold"><Database size={13} className="text-color_6"/>{activeDbName}</p>
          <p className="mt-1 flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={13} className="text-color_6"/>{activeAuthName}</p>
        </>
      }
    >
    >
      <MainAppDashboardViewport
        section={section}
        entries={entries}
        settings={settings}
        enabledCount={enabledCount}
        activeDatabase={activeDatabase}
        activeAuth={activeAuth}
        availableDatabases={availableDatabases}
        databaseChecks={databaseChecks}
        authCheck={authCheck}
        databaseUsage={databaseUsage}
        providerMessage={providerMessage}
        providerBusy={providerBusy}
        busy={busy}
        isSuperAdmin={isSuperAdmin}
        componentInspectorEnabled={componentInspectorEnabled}
        mode={mode}
        theme={theme}
        themes={themes}
        notice={notice}
        setSection={setSection}
        launchHref={launchHref}
        updateApp={updateApp}
        setDatabaseUsage={setDatabaseUsage}
        testDatabase={testDatabase}
        activateDatabase={activateDatabase}
        testAuth={testAuth}
        activateAuth={activateAuth}
        setProviderMessage={setProviderMessage}
        setProviderBusy={setProviderBusy}
        setAvailableDatabases={setAvailableDatabases}
        toggleComponentInspector={toggleComponentInspector}
        toggleMode={toggleMode}
        setTheme={setTheme}
      />
    </DashboardShell>
  );
}
