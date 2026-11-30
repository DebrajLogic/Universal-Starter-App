"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Database,
  ExternalLink,
  Fingerprint,
  Layers,
  Library,
  Newspaper,
  Play,
  RefreshCw,
  Route,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import {
  getActiveProviderSettings,
  getMiniAppRuntimeSettings,
  updateMiniAppRuntimeSettings,
} from "@/MainApp/data/provider.actions";

type DatabaseKey = "local-json" | "appwrite" | "mongodb";
type AppSetting = { enabled: boolean; database: DatabaseKey; auth: "local_session" };
type UsageResponse = {
  ok: boolean;
  byApp?: Array<{ database: DatabaseKey; appId: string; bytes: number; records: number }>;
  error?: string;
};
type Check = { label: string; ok: boolean; detail: string };
type TestResult = { ok: boolean; checkedAt: number; checks: Check[]; message: string };

const DATABASE_LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite Cloud",
  mongodb: "MongoDB Atlas",
};

const APP_ICONS = {
  ecommerce: ShoppingBag,
  blog: Newspaper,
  saas: Layers,
  content_library: Library,
} as const;

function formatBytes(value: number) {
  if (!value) return "0 B";
  if (value < 1024) return value + " B";
  const units = ["KB", "MB", "GB", "TB"];
  let size = value / 1024;
  let unit = "KB";
  for (let index = 1; size >= 1024 && index < units.length; index += 1) {
    size /= 1024;
    unit = units[index] ?? unit;
  }
  return size.toFixed(size >= 100 ? 0 : 1) + " " + unit;
}

function StatusPill({ children, tone = "neutral" }: { children: ReactNode; tone?: "good" | "warning" | "neutral" }) {
  const classes = tone === "good"
    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
    : tone === "warning"
      ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
      : "bg-color_2 text-color_5";
  return <span className={"inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold " + classes}>{children}</span>;
}

function DatabaseCylinder({ percentage }: { percentage: number | null }) {
  const fill = percentage === null ? 0 : Math.max(0, Math.min(100, percentage));
  const fillHeight = 88 * fill / 100;
  return (
    <svg viewBox="0 0 120 142" role="img" aria-label={percentage === null ? "Mini-app data share not available" : percentage + " percent of mini-app data"} className="h-32 w-28 shrink-0">
      <defs>
        <clipPath id="mini-app-cylinder-clip">
          <path d="M18 20 C18 8 102 8 102 20 V112 C102 128 18 128 18 112 Z" />
        </clipPath>
      </defs>
      <path d="M18 20 C18 8 102 8 102 20 V112 C102 128 18 128 18 112 Z" fill="currentColor" opacity=".055" />
      <rect x="18" y={112 - fillHeight} width="84" height={fillHeight + 2} fill="#16A34A" opacity=".78" clipPath="url(#mini-app-cylinder-clip)" />
      <path d="M18 20 C18 8 102 8 102 20 V112 C102 128 18 128 18 112 Z" fill="none" stroke="currentColor" strokeOpacity=".34" strokeWidth="1.7" />
      <ellipse cx="60" cy="20" rx="42" ry="12" fill="#16A34A" fillOpacity={percentage === null ? 0 : .18} stroke="currentColor" strokeOpacity=".34" strokeWidth="1.5" />
      <path d="M18 50 C18 66 102 66 102 50 M18 82 C18 98 102 98 102 82" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="1.2" />
      <text x="60" y="76" textAnchor="middle" fontSize="19" fontWeight="700" fill="currentColor">{percentage === null ? "—" : Math.round(percentage) + "%"}</text>
    </svg>
  );
}

export function MiniAppControlCenter({ onDrawerChange }: { onDrawerChange?: (content: ReactNode | null) => void }) {
  const router = useRouter();
  const [settings, setSettings] = useState<Record<string, AppSetting>>({});
  const [availableDatabases, setAvailableDatabases] = useState<DatabaseKey[]>([]);
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({});
  const [greenFlashId, setGreenFlashId] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apps = useMemo(() => Object.entries(MINI_APP_SWITCHES), []);
  const selectedApp = selectedAppId ? MINI_APP_SWITCHES[selectedAppId] : null;
  const selectedSetting = selectedAppId ? settings[selectedAppId] : null;

  const usageTotals = useMemo(() => {
    const rows = usage?.byApp ?? [];
    const total = rows.reduce((sum, row) => sum + (MINI_APP_SWITCHES[row.appId] ? row.bytes : 0), 0);
    const byApp = rows.reduce<Record<string, number>>((result, row) => {
      if (MINI_APP_SWITCHES[row.appId]) result[row.appId] = (result[row.appId] ?? 0) + row.bytes;
      return result;
    }, {});
    return { total, byApp };
  }, [usage]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [appResult, globalResult, usageResponse] = await Promise.all([
          getMiniAppRuntimeSettings(),
          getActiveProviderSettings(),
          fetch("/api/control-center/database-usage", { cache: "no-store" }).then((response) => response.json() as Promise<UsageResponse>).catch(() => null),
        ]);
        if (!appResult.ok) throw new Error(appResult.error);
        if ("error" in globalResult) throw new Error(globalResult.error);
        if (!active) return;
        setSettings(appResult.settings as Record<string, AppSetting>);
        setAvailableDatabases(globalResult.availableDatabases);
        if (usageResponse?.ok) setUsage(usageResponse);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load mini-app settings.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  async function updateApp(appId: string, patch: Partial<AppSetting>) {
    setBusy(appId);
    setError("");
    setNotice("");
    try {
      const result = await updateMiniAppRuntimeSettings(appId, patch);
      if ("error" in result) throw new Error(result.error);
      setSettings((current) => ({ ...current, [appId]: result.settings as AppSetting }));
      setNotice((MINI_APP_SWITCHES[appId]?.name ?? appId) + " settings saved.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this mini-app.");
    } finally {
      setBusy("");
    }
  }

  function startApp(appId: string) {
    const setting = settings[appId];
    if (!setting?.enabled || busy === appId) return;
    window.open("/" + appId, "_blank", "noopener,noreferrer");
  }

  async function testApp(appId: string) {
    const setting = settings[appId];
    if (!setting) return;
    setBusy("test:" + appId);
    setError("");
    setNotice("");
    setTestResults((current) => ({ ...current, [appId]: { ok: false, checkedAt: Date.now(), checks: [], message: "Testing mini-app…" } }));
    try {
      const [routeResponse, databaseResponse] = await Promise.all([
        fetch("/" + appId, { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/control-center/database-health?provider=" + encodeURIComponent(setting.database), { cache: "no-store", credentials: "same-origin" }),
      ]);
      const databaseResult = await databaseResponse.json() as { ok?: boolean; error?: string; stage?: string };
      const checks: Check[] = [
        {
          label: "Registration & route",
          ok: routeResponse.ok,
          detail: routeResponse.ok ? "MainApp resolved the app route (HTTP " + routeResponse.status + ")." : "App route returned HTTP " + routeResponse.status + ".",
        },
        {
          label: "Database connection",
          ok: databaseResponse.ok && Boolean(databaseResult.ok),
          detail: databaseResult.ok ? DATABASE_LABELS[setting.database] + " connection passed." : databaseResult.error || "Database connection test failed.",
        },
        {
          label: "Authentication configuration",
          ok: setting.auth === "local_session",
          detail: setting.auth === "local_session" ? "MainApp Auth is assigned. This does not test an individual user session." : "No supported authentication provider is assigned.",
        },
      ];
      const ok = checks.every((check) => check.ok);
      const result: TestResult = {
        ok,
        checkedAt: Date.now(),
        checks,
        message: ok ? "All available checks passed." : "One or more checks need attention.",
      };
      setTestResults((current) => ({ ...current, [appId]: result }));
      if (ok) {
        setGreenFlashId(appId);
        if (flashTimer.current) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setGreenFlashId(null), 2200);
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The mini-app test failed.";
      setTestResults((current) => ({
        ...current,
        [appId]: { ok: false, checkedAt: Date.now(), checks: [{ label: "Test request", ok: false, detail: message }], message },
      }));
    } finally {
      setBusy("");
    }
  }

  const selectedBytes = selectedAppId ? usageTotals.byApp[selectedAppId] ?? 0 : 0;
  const selectedShare = usageTotals.total > 0 ? (selectedBytes / usageTotals.total) * 100 : null;

  const drawerContent = useMemo(() => selectedAppId && selectedApp && selectedSetting ? (
            <div className="flex min-h-0 flex-col text-color_4">
              <div className="shrink-0 border-b border-color_3 px-4 py-4 sm:px-5">
                <button type="button" onClick={() => setSelectedAppId(null)} className="mb-4 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-color_5 transition hover:bg-color_2 hover:text-color_4">
                  <ArrowLeft size={16}/> Back to all apps
                </button>
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-color_2 text-color_4">
                    {(() => { const Icon = APP_ICONS[selectedAppId as keyof typeof APP_ICONS] ?? Layers; return <Icon size={24}/>; })()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{selectedApp.name}</h2>
                      <StatusPill tone={testResults[selectedAppId]?.ok ? "good" : selectedSetting.enabled ? "neutral" : "warning"}>
                        {testResults[selectedAppId]?.ok ? "Online" : selectedSetting.enabled ? "Enabled" : "Disabled"}
                      </StatusPill>
                    </div>
                    <p className="mt-1 text-sm leading-5 text-color_5">{selectedApp.description}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedAppId(null)} aria-label="Close app details" className="rounded-lg p-2 text-color_5 hover:bg-color_2 lg:hidden"><X size={20}/></button>
                </div>
              </div>
    
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
                {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">{error}</div>}
                {notice && <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
                <section className="rounded-2xl border border-color_3 bg-color_2/50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">Database footprint</p>
                      <p className="mt-1 text-sm font-semibold text-color_4">Share of all mini-app data</p>
                    </div>
                    <Database size={18} className="text-color_5"/>
                  </div>
                  <div className="mt-3 flex items-center gap-4">
                    <DatabaseCylinder percentage={selectedShare}/>
                    <div className="min-w-0 flex-1">
                      <p className="text-3xl font-bold tracking-tight text-color_4">{selectedShare === null ? "—" : Math.round(selectedShare) + "%"}</p>
                      <p className="mt-1 text-sm font-semibold text-color_4">{formatBytes(selectedBytes)} used by this app</p>
                      <p className="mt-1 text-xs leading-5 text-color_5">{usageTotals.total ? formatBytes(usageTotals.total) + " across all mini-apps" : "Run a database size scan to calculate the app's share."}</p>
                    </div>
                  </div>
                </section>
    
                <section className="space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-color_4">Quick controls</h3>
                    <p className="mt-1 text-xs text-color_5">Core connections between this mini-app and MainApp.</p>
                  </div>
                  <div className="rounded-xl border border-color_3 divide-y divide-color_3">
                    <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div><p className="text-sm font-semibold">App availability</p><p className="text-xs text-color_5">Allow MainApp to serve this app's routes.</p></div>
                      <button type="button" role="switch" aria-checked={selectedSetting.enabled} onClick={() => void updateApp(selectedAppId, { enabled: !selectedSetting.enabled })} disabled={busy !== ""}
                        className={"relative h-7 w-[54px] shrink-0 rounded-full p-1 transition-colors " + (selectedSetting.enabled ? "bg-emerald-600" : "bg-color_3")}>
                        <span className={"block h-5 w-5 rounded-full bg-white shadow-sm transition-transform " + (selectedSetting.enabled ? "translate-x-6" : "translate-x-0")}/>
                      </button>
                    </div>
                    <label className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <span><span className="block text-sm font-semibold">Database provider</span><span className="block text-xs text-color_5">Changing this tests the provider before saving.</span></span>
                      <select value={selectedSetting.database} disabled={busy !== ""} onChange={(event) => void updateApp(selectedAppId, { database: event.target.value as DatabaseKey })}
                        className="min-w-40 rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm text-color_4">
                        {(["local-json", "appwrite", "mongodb"] as const).map((key) => <option key={key} value={key} disabled={!availableDatabases.includes(key)}>{DATABASE_LABELS[key]}{!availableDatabases.includes(key) ? " · disabled" : ""}</option>)}
                      </select>
                    </label>
                    <div className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div><p className="text-sm font-semibold">Authentication</p><p className="text-xs text-color_5">Shared identity from MainApp.</p></div>
                      <StatusPill tone="good"><Fingerprint size={12} className="mr-1"/>MainApp Auth</StatusPill>
                    </div>
                    <div className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div><p className="text-sm font-semibold">Data isolation</p><p className="text-xs text-color_5">App-owned collection boundary.</p></div>
                      <StatusPill tone="good">{selectedApp.tablePrefix || (selectedApp.collections?.length ? selectedApp.collections.join(", ") : "Registered")}</StatusPill>
                    </div>
                  </div>
                </section>
    
                <section className="rounded-xl border border-color_3 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h3 className="text-sm font-bold">App diagnostics</h3><p className="mt-1 text-xs text-color_5">Test the route, database and auth wiring.</p></div>
                    <button type="button" onClick={() => void testApp(selectedAppId)} disabled={busy !== ""} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-color_6 px-3 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50">
                      <Activity size={15}/>{busy === "test:" + selectedAppId ? "Testing…" : "Test app"}
                    </button>
                  </div>
                  {testResults[selectedAppId] && (
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        {testResults[selectedAppId].ok ? <CheckCircle2 size={15} className="text-emerald-600"/> : <CircleAlert size={15} className="text-amber-600"/>}
                        {testResults[selectedAppId].message}
                      </div>
                      {testResults[selectedAppId].checks.map((check) => (
                        <div key={check.label} className="flex items-start gap-2 rounded-lg bg-color_2 p-2.5">
                          {check.ok ? <Check size={14} className="mt-0.5 shrink-0 text-emerald-600"/> : <CircleAlert size={14} className="mt-0.5 shrink-0 text-amber-600"/>}
                          <div className="min-w-0"><p className="text-xs font-semibold">{check.label}</p><p className="mt-0.5 break-words text-[11px] leading-4 text-color_5">{check.detail}</p></div>
                        </div>
                      ))}
                      <p className="text-[10px] text-color_5">Checked {new Date(testResults[selectedAppId].checkedAt).toLocaleString()}</p>
                    </div>
                  )}
                </section>
    
                <section className="space-y-2">
                  <h3 className="text-sm font-bold">Full configuration</h3>
                  <details className="group rounded-xl border border-color_3 p-3" open>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold"><span className="inline-flex items-center gap-2"><Settings2 size={16}/> Registration & identity</span><ChevronDown size={16} className="text-color_5 transition group-open:rotate-180"/></summary>
                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded-lg bg-color_2 p-3"><p className="text-color_5">App ID</p><p className="mt-1 font-semibold">{selectedAppId}</p></div>
                      <div className="rounded-lg bg-color_2 p-3"><p className="text-color_5">Registry</p><p className="mt-1 font-semibold">Registered in MainApp</p></div>
                    </div>
                  </details>
                  <details className="group rounded-xl border border-color_3 p-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold"><span className="inline-flex items-center gap-2"><Route size={16}/> Routing & mounting</span><ChevronDown size={16} className="text-color_5 transition group-open:rotate-180"/></summary>
                    <div className="mt-3 space-y-2 text-xs text-color_5"><p>Base route: <strong className="text-color_4">/{selectedAppId}</strong></p><p>MainApp resolves this route through the generated mini-app registry and the app's route resolver.</p></div>
                  </details>
                  <details className="group rounded-xl border border-color_3 p-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold"><span className="inline-flex items-center gap-2"><ShieldCheck size={16}/> Access & permissions</span><ChevronDown size={16} className="text-color_5 transition group-open:rotate-180"/></summary>
                    <p className="mt-3 text-xs leading-5 text-color_5">MainApp currently supplies the shared local-session identity. App-specific role and access policies remain owned by each mini-app.</p>
                  </details>
                  <details className="group rounded-xl border border-color_3 p-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold"><span className="inline-flex items-center gap-2"><ExternalLink size={16}/> Shared services</span><ChevronDown size={16} className="text-color_5 transition group-open:rotate-180"/></summary>
                    <p className="mt-3 text-xs leading-5 text-color_5">Mini-apps use MainApp's shared database, authentication and notification entry points. Provider implementations stay behind MainApp.</p>
                  </details>
                  <details className="group rounded-xl border border-color_3 p-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold"><span className="inline-flex items-center gap-2"><Layers size={16}/> App shell</span><ChevronDown size={16} className="text-color_5 transition group-open:rotate-180"/></summary>
                    <p className="mt-3 text-xs leading-5 text-color_5">MainApp hosts this app inside the shared shell and provides the platform navigation and chrome.</p>
                  </details>
                  <details className="group rounded-xl border border-color_3 p-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold"><span className="inline-flex items-center gap-2"><Activity size={16}/> Health & diagnostics</span><ChevronDown size={16} className="text-color_5 transition group-open:rotate-180"/></summary>
                    <p className="mt-3 text-xs leading-5 text-color_5">Run Test app above to check the live route and assigned database. Results are shown in the diagnostics panel.</p>
                  </details>
                  <details className="group rounded-xl border border-color_3 p-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold"><span className="inline-flex items-center gap-2"><RefreshCw size={16}/> Maintenance & compatibility</span><ChevronDown size={16} className="text-color_5 transition group-open:rotate-180"/></summary>
                    <p className="mt-3 text-xs leading-5 text-color_5">Migration tools remain in Database Manager. This panel shows the app's platform connection and does not run business operations.</p>
                  </details>
                </section>
    
                <div className="flex flex-wrap gap-2 pb-2">
                  <button type="button" onClick={() => startApp(selectedAppId)} disabled={!selectedSetting.enabled} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_2 disabled:opacity-40"><Play size={14}/> Open mini-app</button>
                  <button type="button" onClick={() => void testApp(selectedAppId)} disabled={busy !== ""} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_2 disabled:opacity-40"><RefreshCw size={14}/> Run checks again</button>
                </div>
              </div>
            </div>
  ) : null, [
    selectedAppId,
    selectedApp,
    selectedSetting,
    settings,
    availableDatabases,
    busy,
    error,
    notice,
    testResults,
    selectedShare,
    selectedBytes,
    usageTotals.total,
  ]);

  useEffect(() => {
    onDrawerChange?.(drawerContent);
  }, [drawerContent, onDrawerChange]);

  useEffect(() => () => {
    onDrawerChange?.(null);
  }, [onDrawerChange]);

  if (loading) {
    return <div className="rounded-2xl border border-color_3 bg-color_1 p-8 text-sm text-color_5">Loading mini-app command center…</div>;
  }

  return (
    <div className="relative flex min-h-[520px] min-w-0 flex-col gap-4 lg:min-h-0 lg:flex-row lg:items-stretch">
      <section className={"min-w-0 flex-1 space-y-4 " + (selectedAppId ? "hidden lg:block" : "block")}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-color_4 sm:text-2xl">Mini-apps</h2>
            <p className="mt-1 text-sm text-color_5">Manage the apps connected to MainApp.</p>
          </div>
          <span className="rounded-full bg-color_2 px-3 py-1.5 text-xs font-semibold text-color_5">{apps.length} registered</span>
        </div>

        {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-2">
          {apps.map(([appId, app]) => {
            const Icon = APP_ICONS[appId as keyof typeof APP_ICONS] ?? Layers;
            const setting = settings[appId] ?? { enabled: app.enabled, database: "local-json" as DatabaseKey, auth: "local_session" as const };
            const test = testResults[appId];
            const isSelected = selectedAppId === appId;
            const isBusy = busy === appId;
            const status = test?.ok ? "Online" : test && !test.ok && test.checks.length ? "Needs attention" : setting.enabled ? "Not tested" : "Disabled";
            const statusTone = test?.ok ? "good" : test && !test.ok && test.checks.length ? "warning" : "neutral";
            return (
              <article
                key={appId}
                className={
                  "group flex min-h-[230px] flex-col rounded-2xl border bg-color_1 p-4 transition-all duration-300 sm:p-5 " +
                  (greenFlashId === appId
                    ? "border-emerald-500 bg-emerald-500/10 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]"
                    : isSelected
                      ? "border-color_6 shadow-sm"
                      : "border-color_3 hover:-translate-y-0.5 hover:border-color_5/50 hover:shadow-md")
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => setSelectedAppId(appId)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-color_2 text-color_4"><Icon size={23}/></span>
                    <span className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">Mini-app</span>
                      <span className="mt-0.5 block text-xs font-semibold text-color_5">View details</span>
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusPill tone={statusTone}>{status}</StatusPill>
                    <button type="button" onClick={() => setSelectedAppId(appId)} aria-label={"Configure " + app.name} title="Configure"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-color_3 bg-color_2 text-color_4 transition hover:bg-color_3 focus:outline-none focus:ring-2 focus:ring-color_6">
                      <Settings2 size={21}/>
                    </button>
                  </div>
                </div>

                <button type="button" onClick={() => setSelectedAppId(appId)} className="mt-4 text-left">
                  <span className="block text-2xl font-bold leading-tight tracking-tight text-color_4 sm:text-[26px]">{app.name}</span>
                  <span className="mt-2 block min-h-10 text-sm leading-5 text-color_5">{app.description}</span>
                </button>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-color_3 pt-4">
                  <button type="button" onClick={() => startApp(appId)} disabled={!setting.enabled || isBusy}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-color_6 px-4 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_rgba(0,0,0,0.18)] transition-all duration-100 hover:brightness-110 active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40">
                    <Play size={16} fill="currentColor"/>Start
                  </button>
                  <div className="flex flex-col items-end gap-1">
                    <button type="button" role="switch" aria-checked={setting.enabled} aria-label={(setting.enabled ? "Disable " : "Enable ") + app.name}
                      onClick={() => void updateApp(appId, { enabled: !setting.enabled })} disabled={busy !== ""}
                      className={"relative h-7 w-[52px] rounded-full p-1 transition-colors focus:outline-none focus:ring-2 focus:ring-color_6 focus:ring-offset-2 " + (setting.enabled ? "bg-emerald-600" : "bg-color_3")}>
                      <span className={"block h-5 w-5 rounded-full bg-white shadow-sm transition-transform " + (setting.enabled ? "translate-x-5" : "translate-x-0")}/>
                    </button>
                    <span className="text-[10px] font-semibold text-color_5">{setting.enabled ? "Enabled" : "Disabled"}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {selectedAppId && <div className="fixed inset-0 z-40 flex min-h-0 flex-col bg-color_1 xl:hidden">{drawerContent}</div>}
    </div>
  );
}
