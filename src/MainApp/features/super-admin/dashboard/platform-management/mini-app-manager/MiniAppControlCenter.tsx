"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Cloud,
  Database,
  ExternalLink,
  Fingerprint,
  HardDrive,
  Layers,
  Library,
  LoaderCircle,
  Newspaper,
  Play,
  Server,
  Settings2,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import {
  getActiveProviderSettings,
  getMiniAppRuntimeSettings,
  updateMiniAppRuntimeSettings,
  testMiniAppAuthConnection,
} from "@/MainApp/data/provider.actions";

type DatabaseKey = "local-json" | "appwrite" | "mongodb";
type AppSetting = { enabled: boolean; database: DatabaseKey; auth: "local_session" };
type ConfigTab = "database" | "authentication" | null;
type ConnectionCheckState = "unknown" | "checking" | "connected" | "error";
type AppConnectionState = { database: ConnectionCheckState; authentication: ConnectionCheckState; databaseMessage?: string; authenticationMessage?: string };
type UsageResponse = {
  ok: boolean;
  byApp?: Array<{ database: DatabaseKey; appId: string; bytes: number; records: number }>;
  usage?: Partial<Record<DatabaseKey, {
    configured: boolean;
    enabled: boolean;
    estimatedBytes: number | null;
    status: string;
  }>>;
  error?: string;
};
type Check = { label: string; ok: boolean; detail: string };
type TestResult = { ok: boolean; checkedAt: number; checks: Check[]; message: string };
type ConnectionFeedback = { type: "database" | "authentication"; provider: string; status: "connecting" | "connected" | "error"; message: string };

const DATABASE_OPTIONS: Array<{
  key: DatabaseKey;
  label: string;
  description: string;
  Icon: LucideIcon;
}> = [
  { key: "local-json", label: "Local JSON", description: "Local file database", Icon: HardDrive },
  { key: "appwrite", label: "Appwrite Cloud", description: "Hosted database", Icon: Cloud },
  { key: "mongodb", label: "MongoDB Atlas", description: "Cloud document database", Icon: Server },
];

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

function formatGigabytes(value: number | null) {
  return value === null ? "—" : (value / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}

function StatusPill({
  children,
  tone = "neutral",
  pulse = false,
}: {
  children: ReactNode;
  tone?: "good" | "warning" | "neutral" | "info" | "danger";
  pulse?: boolean;
}) {
  const classes = tone === "good"
    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
    : tone === "warning"
      ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
      : tone === "danger"
        ? "bg-red-500/10 text-red-700 dark:text-red-400"
        : tone === "info"
          ? "bg-sky-500/10 text-sky-700 dark:text-sky-400"
          : "bg-color_2 text-color_5";
  return (
    <span className={"inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold " + classes + (pulse ? " animate-pulse" : "")}>
      {children}
    </span>
  );
}

function DatabaseCylinder({
  percentage,
  bytes,
}: {
  percentage: number | null;
  bytes: number | null;
}) {
  const fill = percentage === null ? 0 : Math.max(0, Math.min(100, percentage));
  const fillHeight = 88 * fill / 100;
  return (
    <svg
      viewBox="0 0 120 142"
      role="img"
      aria-label={percentage === null
        ? "Mini-app data share not available"
        : formatGigabytes(bytes) + ", " + Math.round(percentage) + " percent of mini-app data"}
      className="h-36 w-32 shrink-0"
    >
      <defs>
        <clipPath id="mini-app-cylinder-clip">
          <path d="M18 20 C18 8 102 8 102 20 V112 C102 128 18 128 18 112 Z" />
        </clipPath>
      </defs>
      <path d="M18 20 C18 8 102 8 102 20 V112 C102 128 18 128 18 112 Z" fill="currentColor" opacity=".055" />
      <rect
        x="18"
        y={112 - fillHeight}
        width="84"
        height={fillHeight + 2}
        fill="#16A34A"
        opacity=".78"
        clipPath="url(#mini-app-cylinder-clip)"
      />
      <path d="M18 20 C18 8 102 8 102 20 V112 C102 128 18 128 18 112 Z" fill="none" stroke="currentColor" strokeOpacity=".34" strokeWidth="1.7" />
      <ellipse cx="60" cy="20" rx="42" ry="12" fill="#16A34A" fillOpacity={percentage === null ? 0 : .18} stroke="currentColor" strokeOpacity=".34" strokeWidth="1.5" />
      <path d="M18 50 C18 66 102 66 102 50 M18 82 C18 98 102 98 102 82" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="1.2" />
      <text x="60" y="70" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor">
        {formatGigabytes(bytes)}
      </text>
      <text x="60" y="91" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
        {percentage === null ? "Not scanned" : Math.round(percentage) + "%"}
      </text>
    </svg>
  );
}

function ServiceSummaryCard({
  title,
  value,
  detail,
  Icon,
  onClick,
}: {
  title: string;
  value: string;
  detail: string;
  Icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group min-w-0 rounded-xl border border-color_3 bg-color_1 p-3 text-left transition hover:border-color_6/60 hover:bg-color_2 focus:outline-none focus:ring-2 focus:ring-color_6"
    >
      <div className="flex items-center justify-between gap-2">
        <Icon size={17} className="shrink-0 text-color_5" />
        <ChevronRight size={15} className="shrink-0 text-color_5 transition group-hover:translate-x-0.5" />
      </div>
      <p className="mt-2 text-xs font-semibold text-color_5">{title}</p>
      <p className="mt-0.5 truncate text-sm font-bold text-color_4">{value}</p>
      <p className="mt-1 text-[10px] font-medium text-color_5">{detail}</p>
    </button>
  );
}

function QuickAction({
  children,
  detail,
  Icon,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  detail: string;
  Icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group relative flex min-h-[104px] min-w-0 flex-col items-start rounded-xl border border-color_3 bg-color_1 p-3 text-left transition hover:border-color_5/60 hover:bg-color_2 focus:outline-none focus:ring-2 focus:ring-color_6 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-color_2 text-color_4 transition group-hover:bg-color_3">
        <Icon size={16} />
      </span>
      <span className="mt-auto min-w-0 w-full pr-4">
        <span className="block truncate text-xs font-bold text-color_4">{children}</span>
        <span className="mt-0.5 block truncate text-[10px] text-color_5">{detail}</span>
      </span>
      <ChevronRight size={13} className="absolute right-3 top-4 text-color_5 transition group-hover:translate-x-0.5" />
    </button>
  );
}

export function MiniAppControlCenter({
  onDrawerChange,
}: {
  onDrawerChange?: (content: ReactNode | null) => void;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<Record<string, AppSetting>>({});
  const [availableDatabases, setAvailableDatabases] = useState<DatabaseKey[]>([]);
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [previewAppId, setPreviewAppId] = useState<string | null>(null);
  const [activeConfigTab, setActiveConfigTab] = useState<ConfigTab>(null);
  const [connectionStatus, setConnectionStatus] = useState<Record<string, AppConnectionState>>({});
  const [pendingDatabase, setPendingDatabase] = useState<DatabaseKey | null>(null);
  const [authPanelOpen, setAuthPanelOpen] = useState(false);
  const [connectionFeedback, setConnectionFeedback] = useState<ConnectionFeedback | null>(null);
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
  const previewApp = previewAppId ? MINI_APP_SWITCHES[previewAppId] : null;
  const previewSetting = previewAppId ? settings[previewAppId] : null;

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
          fetch("/api/control-center/database-usage", { cache: "no-store" })
            .then((response) => response.json() as Promise<UsageResponse>)
            .catch(() => null),
        ]);
        if (!appResult.ok) throw new Error(appResult.error);
        if ("error" in globalResult) throw new Error(globalResult.error);
        if (!active) return;
        setSettings(appResult.settings as Record<string, AppSetting>);
        setPreviewAppId((current) => current ?? Object.keys(appResult.settings)[0] ?? null);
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

  useEffect(() => {
    if (!selectedAppId || !selectedSetting) return;
    let active = true;
    const appId = selectedAppId;
    const database = selectedSetting.database;
    setConnectionStatus((current) => ({ ...current, [appId]: { database: "checking", authentication: "checking" } }));
    async function verifyConnections() {
      const [databaseResult, authResult] = await Promise.all([
        fetch("/api/control-center/database-health?provider=" + encodeURIComponent(database), { cache: "no-store", credentials: "same-origin" })
          .then(async (response) => ({ ok: response.ok, body: await response.json() as { ok?: boolean; error?: string } }))
          .catch((error: unknown) => ({ ok: false, body: { ok: false, error: error instanceof Error ? error.message : "Database check failed." } })),
        testMiniAppAuthConnection(appId).catch((error: unknown) => ({ ok: false as const, error: error instanceof Error ? error.message : "Authentication check failed." })),
      ]);
      if (!active) return;
      const databaseOk = databaseResult.ok && Boolean(databaseResult.body.ok);
      const authOk = !("error" in authResult);
      const authMessage = "error" in authResult ? authResult.error : authResult.message;
      setConnectionStatus((current) => ({ ...current, [appId]: {
        database: databaseOk ? "connected" : "error",
        authentication: authOk ? "connected" : "error",
        databaseMessage: databaseOk ? (DATABASE_OPTIONS.find((option) => option.key === database)?.label ?? database) + " connection passed." : databaseResult.body.error ?? "Database connection check failed.",
        authenticationMessage: authMessage,
      } }));
    }
    void verifyConnections();
    return () => { active = false; };
  }, [selectedAppId, selectedSetting?.database, selectedSetting?.auth]);
  async function updateApp(appId: string, patch: Partial<AppSetting>) {
    setBusy(appId);
    setError("");
    setNotice("");
    try {
      const result = await updateMiniAppRuntimeSettings(appId, patch);
      if ("error" in result) throw new Error(result.error);
      setSettings((current) => ({ ...current, [appId]: result.settings as AppSetting }));
      setPendingDatabase(null);
      setNotice((MINI_APP_SWITCHES[appId]?.name ?? appId) + " settings saved.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this mini-app.");
    } finally {
      setBusy("");
    }
  }

  const openApp = useCallback((appId: string) => {
    const setting = settings[appId];
    if (!setting?.enabled || busy !== "") return;
    window.open("/" + appId, "_blank", "noopener,noreferrer");
  }, [settings, busy]);

  const testApp = useCallback(async (appId: string) => {
    const setting = settings[appId];
    if (!setting) return;
    setBusy("test:" + appId);
    setError("");
    setNotice("");
    setTestResults((current) => ({
      ...current,
      [appId]: { ok: false, checkedAt: Date.now(), checks: [], message: "Testing mini-app…" },
    }));
    try {
      const [routeResponse, databaseResponse] = await Promise.all([
        fetch("/" + appId, { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/control-center/database-health?provider=" + encodeURIComponent(setting.database), {
          cache: "no-store",
          credentials: "same-origin",
        }),
      ]);
      const databaseResult = await databaseResponse.json() as { ok?: boolean; error?: string };
      const checks: Check[] = [
        {
          label: "Registration & route",
          ok: routeResponse.ok,
          detail: routeResponse.ok
            ? "MainApp resolved the app route (HTTP " + routeResponse.status + ")."
            : "App route returned HTTP " + routeResponse.status + ".",
        },
        {
          label: "Database connection",
          ok: databaseResponse.ok && Boolean(databaseResult.ok),
          detail: databaseResult.ok
            ? DATABASE_OPTIONS.find((option) => option.key === setting.database)?.label + " connection passed."
            : databaseResult.error || "Database connection test failed.",
        },
        {
          label: "Authentication assignment",
          ok: setting.auth === "local_session",
          detail: setting.auth === "local_session"
            ? "MainApp Local JSON Auth is assigned. This check does not verify an individual user session."
            : "No supported authentication provider is assigned.",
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
        [appId]: {
          ok: false,
          checkedAt: Date.now(),
          checks: [{ label: "Test request", ok: false, detail: message }],
          message,
        },
      }));
    } finally {
      setBusy("");
    }
  }, [settings]);

  function selectApp(appId: string) {
    setSelectedAppId(appId);
    setPreviewAppId(appId);
    setActiveConfigTab(null);
    setPendingDatabase(null);
    setAuthPanelOpen(false);
    setConnectionFeedback(null);
    setError("");
    setNotice("");
  }

  function backToApps() {
    setSelectedAppId(null);
    setActiveConfigTab(null);
    setPendingDatabase(null);
    setAuthPanelOpen(false);
    setConnectionFeedback(null);
    setError("");
    setNotice("");
  }

  async function connectDatabase() {
    if (!selectedAppId || !pendingDatabase) return;
    const provider = pendingDatabase;
    const label = DATABASE_OPTIONS.find((option) => option.key === provider)?.label ?? provider;
    setBusy("connect-db:" + selectedAppId);
    setError("");
    setNotice("");
    setConnectionFeedback({ type: "database", provider, status: "connecting", message: "Connecting to " + label + "…" });
    try {
      const result = await updateMiniAppRuntimeSettings(selectedAppId, { database: provider });
      if ("error" in result) throw new Error(result.error);
      setSettings((current) => ({ ...current, [selectedAppId]: result.settings as AppSetting }));
      setConnectionStatus((current) => ({ ...current, [selectedAppId]: { ...(current[selectedAppId] ?? { database: "unknown", authentication: "unknown" }), database: "connected", databaseMessage: label + " connection passed." } }));
      setConnectionFeedback({
        type: "database", provider, status: "connected",
        message: label + " passed its server-side connection check. New requests now use this database. Existing records are not copied.",
      });
      setNotice(label + " connected for " + (MINI_APP_SWITCHES[selectedAppId]?.name ?? selectedAppId) + ".");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not connect to " + label + ".";
      setConnectionStatus((current) => ({ ...current, [selectedAppId]: { ...(current[selectedAppId] ?? { database: "unknown", authentication: "unknown" }), database: "error", databaseMessage: message } }));
      setConnectionFeedback({ type: "database", provider, status: "error", message });
      setError(message);
    } finally {
      setBusy("");
    }
  }

  async function connectAuthentication() {
    if (!selectedAppId) return;
    setBusy("connect-auth:" + selectedAppId);
    setError("");
    setConnectionFeedback({ type: "authentication", provider: "local_session", status: "connecting", message: "Connecting to MainApp Local JSON Auth…" });
    try {
      const result = await testMiniAppAuthConnection(selectedAppId);
      if ("error" in result) throw new Error(result.error);
      setConnectionStatus((current) => ({ ...current, [selectedAppId]: { ...(current[selectedAppId] ?? { database: "unknown", authentication: "unknown" }), authentication: "connected", authenticationMessage: result.message } }));
      setConnectionFeedback({ type: "authentication", provider: "local_session", status: "connected", message: result.message });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not verify MainApp Local JSON Auth.";
      setConnectionStatus((current) => ({ ...current, [selectedAppId]: { ...(current[selectedAppId] ?? { database: "unknown", authentication: "unknown" }), authentication: "error", authenticationMessage: message } }));
      setConnectionFeedback({ type: "authentication", provider: "local_session", status: "error", message });
      setError(message);
    } finally {
      setBusy("");
    }
  }

  const previewBytes = previewAppId && usageTotals.total > 0
    ? usageTotals.byApp[previewAppId] ?? 0
    : null;
  const previewShare = usageTotals.total > 0 && previewBytes !== null
    ? (previewBytes / usageTotals.total) * 100
    : null;

  const drawerContent = useMemo(() => {
    if (!previewAppId || !previewApp || !previewSetting) return null;

    const test = testResults[previewAppId];
    const statusTone = previewSetting.enabled ? "good" : "warning";
    const currentDatabase = DATABASE_OPTIONS.find((option) => option.key === previewSetting.database)?.label ?? previewSetting.database;
    const openConfig = (tab: ConfigTab) => {
      setSelectedAppId(previewAppId);
      setActiveConfigTab(tab);
      setPendingDatabase(null);
      setAuthPanelOpen(false);
      setConnectionFeedback(null);
      setError("");
      setNotice("");
    };

    return (
      <div className="flex h-full min-h-0 flex-col text-color_4">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-color_3 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">Mini-app status</p>
            <h2 className="mt-1 truncate text-lg font-bold tracking-tight">{previewApp.name}</h2>
          </div>
          <StatusPill tone={statusTone}>{previewSetting.enabled ? "Enabled" : "Disabled"}</StatusPill>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {error && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}

          <section className="rounded-2xl border border-color_3 bg-color_2/35 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Mini-app data</h3>
                <p className="mt-0.5 text-[11px] text-color_5">Share of all mini-app data</p>
              </div>
              <Database size={17} className="text-color_5" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <DatabaseCylinder percentage={previewShare} bytes={previewBytes} />
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold">{previewBytes === null ? "—" : formatBytes(previewBytes)}</p>
                <p className="mt-0.5 text-xs text-color_5">Used by this app</p>
                <div className="my-2 h-px bg-color_3" />
                <p className="text-xs font-semibold">{usageTotals.total ? formatBytes(usageTotals.total) : "—"}</p>
                <p className="mt-0.5 text-[10px] leading-4 text-color_5">Combined mini-app data</p>
              </div>
            </div>
            {previewShare === null && (
              <p className="mt-1 text-[10px] leading-4 text-color_5">
                Storage appears after a database size scan has saved a baseline.
              </p>
            )}
          </section>

          <section className="grid grid-cols-2 gap-2">
            <ServiceSummaryCard
              title="Database"
              value={currentDatabase}
              detail="Assigned provider"
              Icon={Database}
              onClick={() => openConfig("database")}
            />
            <ServiceSummaryCard
              title="Authentication"
              value="MainApp Local Auth"
              detail="Shared identity service"
              Icon={Fingerprint}
              onClick={() => openConfig("authentication")}
            />
          </section>

          <section className="rounded-xl border border-color_3 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold">App diagnostics</h3>
                <p className="mt-0.5 text-[10px] text-color_5">Route, database and auth assignment</p>
              </div>
              <button
                type="button"
                onClick={() => void testApp(previewAppId)}
                disabled={busy !== ""}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-color_6 px-3 py-2 text-[11px] font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                <Activity size={14} />
                {busy === "test:" + previewAppId ? "Testing…" : "Test"}
              </button>
            </div>
            {test ? (
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  {test.ok
                    ? <CheckCircle2 size={14} className="text-emerald-600" />
                    : <CircleAlert size={14} className="text-amber-600" />}
                  <span>{test.message}</span>
                </div>
                {test.checks.map((check) => (
                  <div key={check.label} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="min-w-0 truncate text-color_5">{check.label}</span>
                    <StatusPill tone={check.ok ? "good" : "danger"}>{check.ok ? "Passed" : "Failed"}</StatusPill>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-[11px] leading-4 text-color_5">Run a test to check this app's live route and assigned database.</p>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="px-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-color_5">Quick actions</h3>
            <div className="grid grid-cols-2 gap-2">
              <QuickAction
                Icon={ExternalLink}
                detail="Open in a new tab"
                onClick={() => openApp(previewAppId)}
                disabled={!previewSetting.enabled || busy !== ""}
              >
                Open mini-app
              </QuickAction>
              <QuickAction
                Icon={Settings2}
                detail="Change database or auth service"
                onClick={() => openConfig("database")}
              >
                Configure connections
              </QuickAction>
            </div>
          </section>
        </div>
      </div>
    );
  }, [
    previewAppId,
    previewApp,
    previewSetting,
    previewBytes,
    previewShare,
    usageTotals.total,
    error,
    notice,
    testResults,
    busy,
    testApp,
    openApp,
  ]);

  useEffect(() => {
    onDrawerChange?.(selectedAppId ? null : drawerContent);
  }, [drawerContent, onDrawerChange, selectedAppId]);

  useEffect(() => () => {
    onDrawerChange?.(null);
  }, [onDrawerChange]);

  if (loading) {
    return <div className="rounded-2xl border border-color_3 bg-color_1 p-8 text-sm text-color_5">Loading mini-app command center…</div>;
  }

  const selectedStatus = selectedAppId && settings[selectedAppId]
    ? (settings[selectedAppId].enabled ? "Enabled" : "Disabled")
    : "Enabled";

  const detailView = selectedAppId && selectedApp && selectedSetting ? (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <button
        type="button"
        onClick={backToApps}
        className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-color_5 transition hover:bg-color_2 hover:text-color_4 focus:outline-none focus:ring-2 focus:ring-color_6"
      >
        <ArrowLeft size={16} />
        Back to all mini-apps
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-color_3 pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-color_2 text-color_4">
            {(() => {
              const Icon = APP_ICONS[selectedAppId as keyof typeof APP_ICONS] ?? Layers;
              return <Icon size={23} />;
            })()}
          </span>
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight text-color_4 sm:text-3xl">{selectedApp.name}</h2>
            <p className="mt-1 text-xs text-color_5">Mini-app platform connections</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill tone={selectedSetting.enabled ? "good" : "warning"}>{selectedStatus}</StatusPill>

        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Mini-app service connections">
        <button type="button" aria-expanded={activeConfigTab === "database"} onClick={() => { setActiveConfigTab(activeConfigTab === "database" ? null : "database"); setPendingDatabase(null); setConnectionFeedback(null); }} className={"rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-color_6 " + (activeConfigTab === "database" ? "border-color_6 bg-color_2/60" : "border-color_3 bg-color_1 hover:border-color_5/60 hover:bg-color_2/40")}>
          <div className="flex items-center justify-between gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_2"><Database size={19}/></span>
            <StatusPill tone={connectionStatus[selectedAppId]?.database === "connected" ? "good" : connectionStatus[selectedAppId]?.database === "checking" ? "info" : connectionStatus[selectedAppId]?.database === "error" ? "danger" : "neutral"}>{connectionStatus[selectedAppId]?.database === "connected" ? "Connected" : connectionStatus[selectedAppId]?.database === "checking" ? "Checking…" : connectionStatus[selectedAppId]?.database === "error" ? "Needs attention" : "Not checked"}</StatusPill>
          </div><h3 className="mt-4 text-base font-bold">Database</h3>
          <p className="mt-1 text-sm font-semibold text-color_4">{DATABASE_OPTIONS.find((option) => option.key === selectedSetting.database)?.label ?? selectedSetting.database}</p>
          <p className="mt-1 text-xs leading-5 text-color_5">{connectionStatus[selectedAppId]?.databaseMessage ?? "Assigned provider. Select to view and change the connection."}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-color_5">{activeConfigTab === "database" ? "Hide providers" : "Manage database"} <ChevronRight size={14}/></span>
        </button>
        <button type="button" aria-expanded={activeConfigTab === "authentication"} onClick={() => { setActiveConfigTab(activeConfigTab === "authentication" ? null : "authentication"); setAuthPanelOpen(false); setConnectionFeedback(null); }} className={"rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-color_6 " + (activeConfigTab === "authentication" ? "border-color_6 bg-color_2/60" : "border-color_3 bg-color_1 hover:border-color_5/60 hover:bg-color_2/40")}>
          <div className="flex items-center justify-between gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_2"><Fingerprint size={19}/></span>
            <StatusPill tone={connectionStatus[selectedAppId]?.authentication === "connected" ? "good" : connectionStatus[selectedAppId]?.authentication === "checking" ? "info" : connectionStatus[selectedAppId]?.authentication === "error" ? "danger" : "neutral"}>{connectionStatus[selectedAppId]?.authentication === "connected" ? "Connected" : connectionStatus[selectedAppId]?.authentication === "checking" ? "Checking…" : connectionStatus[selectedAppId]?.authentication === "error" ? "Needs attention" : "Not checked"}</StatusPill>
          </div><h3 className="mt-4 text-base font-bold">Authentication</h3>
          <p className="mt-1 text-sm font-semibold text-color_4">MainApp Local JSON Auth</p>
          <p className="mt-1 text-xs leading-5 text-color_5">{connectionStatus[selectedAppId]?.authenticationMessage ?? "Shared identity service. Select to view and verify the connection."}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-color_5">{activeConfigTab === "authentication" ? "Hide providers" : "Manage authentication"} <ChevronRight size={14}/></span>
        </button>
      </section>

      {activeConfigTab === "database" ? (
        <section className="rounded-2xl border border-color_3 bg-color_1 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">Choose a database</h3>
              <p className="mt-1 max-w-2xl text-sm leading-5 text-color_5">
                Select where this mini-app reads and writes its data. MainApp checks the connection before saving.
              </p>
            </div>
            <StatusPill tone="neutral">
              Assigned: {DATABASE_OPTIONS.find((option) => option.key === selectedSetting.database)?.label ?? selectedSetting.database}
            </StatusPill>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {DATABASE_OPTIONS.map(({ key, label, description, Icon }) => {
              const current = selectedSetting.database === key;
              const providerInfo = usage?.usage?.[key];
              const configured = providerInfo?.configured ?? key === "local-json";
              const ready = availableDatabases.includes(key) && configured;
              const stateLabel = current ? "Current" : ready ? "Ready to use" : "Unavailable";
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!ready || busy !== ""}
                  onClick={() => { setPendingDatabase(key); setConnectionFeedback(null); }}
                  className={
                    "flex min-h-40 flex-col rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-color_6 disabled:cursor-not-allowed " +
                    (current
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : ready
                        ? "border-color_3 bg-color_2/30 hover:border-color_6/60 hover:bg-color_2/70"
                        : "border-color_3 bg-color_2/15 opacity-55")
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-color_2">
                      <Icon size={19} />
                    </span>
                    {current
                      ? <CheckCircle2 size={17} className="text-emerald-600" />
                      : ready
                        ? <ChevronRight size={17} className="text-color_5" />
                        : <CircleAlert size={17} className="text-color_5" />}
                  </div>
                  <span className="mt-4 block text-sm font-bold">{label}</span>
                  <span className="mt-1 block text-xs text-color_5">{description}</span>
                  <span className={"mt-auto pt-3 text-[11px] font-semibold " + (current ? "text-emerald-600 dark:text-emerald-400" : ready ? "text-color_5" : "text-amber-600 dark:text-amber-400")}>
                    {stateLabel}
                  </span>
                  {!ready && !current && (
                    <span className="mt-1 text-[10px] leading-4 text-color_5">
                      {providerInfo?.configured === false ? "Provider credentials are not set." : "Disabled in platform settings."}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {pendingDatabase && (
            <div className="mt-5 rounded-xl border border-color_3 bg-color_2/30 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-color_5">Selected provider</p>
                  <h4 className="mt-1 text-sm font-bold">
                    {DATABASE_OPTIONS.find((option) => option.key === pendingDatabase)?.label}
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-color_5">
                    Connect checks this provider on the server before saving. New requests use it after the check passes. Existing records are not copied.
                  </p>
                  {connectionFeedback?.type === "database" && connectionFeedback.provider === pendingDatabase && (
                    <p
                      role={connectionFeedback.status === "error" ? "alert" : "status"}
                      className={"mt-3 rounded-lg p-3 text-xs leading-5 " + (
                        connectionFeedback.status === "connected"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : connectionFeedback.status === "error"
                            ? "bg-red-500/10 text-red-700 dark:text-red-300"
                            : "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      )}
                    >
                      {connectionFeedback.message}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { setPendingDatabase(null); setConnectionFeedback(null); }}
                    disabled={busy !== ""}
                    className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold text-color_5 transition hover:bg-color_2 hover:text-color_4"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void connectDatabase()}
                    disabled={busy !== ""}
                    className="inline-flex items-center gap-2 rounded-lg bg-color_6 px-3 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    {busy === "connect-db:" + selectedAppId
                      ? <LoaderCircle size={14} className="animate-spin" />
                      : <Check size={14} />}
                    {busy === "connect-db:" + selectedAppId ? "Connecting…" : "Connect"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : activeConfigTab === "authentication" ? (
        <section className="rounded-2xl border border-color_3 bg-color_1 p-4 sm:p-6">
          <div>
            <h3 className="text-lg font-bold">Authentication service</h3>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-color_5">
              Mini-apps currently use MainApp's shared server-side identity and session service.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => { setAuthPanelOpen(true); setConnectionFeedback(null); }}
              className="rounded-xl border border-emerald-500/50 bg-emerald-500/5 p-4 text-left transition hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-color_6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-color_2">
                  <Fingerprint size={19} />
                </span>
                <StatusPill tone="neutral">Assigned</StatusPill>
              </div>
              <h4 className="mt-4 text-sm font-bold">MainApp Local JSON Auth</h4>
              <p className="mt-1 text-xs leading-5 text-color_5">Shared account store with server-side sessions. Select to verify the current connection.</p>
            </button>

            <div className="rounded-xl border border-color_3 bg-color_2/20 p-4 opacity-60">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-color_2">
                  <ShieldCheck size={19} />
                </span>
                <StatusPill>Not configured</StatusPill>
              </div>
              <h4 className="mt-4 text-sm font-bold">OAuth</h4>
              <p className="mt-1 text-xs leading-5 text-color_5">The provider adapter is still a placeholder. It cannot be selected yet.</p>
            </div>
          </div>

          {authPanelOpen && (
            <div className="mt-4 rounded-xl border border-color_3 bg-color_2/30 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-color_5">Selected provider</p>
                  <h4 className="mt-1 text-sm font-bold">MainApp Local JSON Auth</h4>
                  <p className="mt-1 text-xs leading-5 text-color_5">
                    This service is shared by all mini-apps. Connect verifies the current admin session against the server-side account store.
                  </p>
                  {connectionFeedback?.type === "authentication" && (
                    <p
                      role={connectionFeedback.status === "error" ? "alert" : "status"}
                      className={"mt-3 rounded-lg p-3 text-xs leading-5 " + (
                        connectionFeedback.status === "connected"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : connectionFeedback.status === "error"
                            ? "bg-red-500/10 text-red-700 dark:text-red-300"
                            : "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      )}
                    >
                      {connectionFeedback.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void connectAuthentication()}
                  disabled={busy !== ""}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-color_6 px-3 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                >
                  {busy === "connect-auth:" + selectedAppId
                    ? <LoaderCircle size={14} className="animate-spin" />
                    : <Check size={14} />}
                  {busy === "connect-auth:" + selectedAppId ? "Connecting…" : "Connect"}
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 rounded-xl border border-color_3 bg-color_2/30 p-3 text-xs leading-5 text-color_5">
            Authentication is shared by MainApp today. OAuth remains unavailable until a real server-side provider adapter is added.
          </div>
        </section>
      ) : null}
    </div>
  ) : null;

  return (
    <div className="relative min-h-0 min-w-0 w-full">
      {selectedAppId && detailView ? (
        <div className="min-h-0 w-full">
          <div className="hidden min-h-0 lg:block">{detailView}</div>
          <div className="fixed inset-0 z-40 overflow-y-auto bg-color_1 p-4 lg:hidden">
            {detailView}
          </div>
        </div>
      ) : (
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-color_4 sm:text-2xl">Mini-apps</h2>
              <p className="mt-1 text-sm text-color_5">Manage the apps connected to MainApp.</p>
            </div>
            <span className="rounded-full bg-color_2 px-3 py-1.5 text-xs font-semibold text-color_5">
              {apps.length} registered
            </span>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-2">
            {apps.map(([appId, app]) => {
              const Icon = APP_ICONS[appId as keyof typeof APP_ICONS] ?? Layers;
              const setting = settings[appId] ?? {
                enabled: app.enabled,
                database: "local-json" as DatabaseKey,
                auth: "local_session" as const,
              };
              const test = testResults[appId];
              const isBusy = busy === appId;
              const testing = busy === "test:" + appId;
              const status = testing
                ? "Testing"
                : test?.ok
                  ? "Online"
                  : test && !test.ok && test.checks.length
                    ? "Needs attention"
                    : setting.enabled
                      ? "Enabled"
                      : "Disabled";
              const statusTone = testing
                ? "info"
                : test?.ok
                  ? "good"
                  : test && !test.ok && test.checks.length
                    ? "danger"
                    : setting.enabled
                      ? "good"
                      : "warning";

              return (
                <article
                  key={appId}
                  onMouseEnter={() => setPreviewAppId(appId)}
                  onFocusCapture={() => setPreviewAppId(appId)}
                  className={
                    "group flex min-h-[218px] flex-col rounded-2xl border bg-color_1 p-4 transition-all duration-300 sm:p-5 " +
                    (greenFlashId === appId
                      ? "border-emerald-500 bg-emerald-500/10 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]"
                      : test && !test.ok && test.checks.length
                        ? "border-red-500/60"
                        : "border-color_3 hover:-translate-y-0.5 hover:border-color_5/50 hover:shadow-md")
                  }
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-color_2 text-color_4">
                      <Icon size={22} />
                    </span>
                    <StatusPill tone={statusTone} pulse={testing}>{status}</StatusPill>
                  </div>

                  <button type="button" onClick={() => selectApp(appId)} className="mt-5 text-left">
                    <span className="block text-2xl font-bold leading-tight tracking-tight text-color_4 sm:text-[26px]">
                      {app.name}
                    </span>
                  </button>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-color_3 pt-4">
                    <button
                      type="button"
                      onClick={() => selectApp(appId)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-color_3 bg-color_2 px-3 py-2 text-xs font-bold text-color_4 transition hover:border-color_5/60 hover:bg-color_3 focus:outline-none focus:ring-2 focus:ring-color_6"
                    >
                      <Settings2 size={15} />
                      Configure
                    </button>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openApp(appId)}
                        disabled={!setting.enabled || isBusy || busy !== ""}
                        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-color_6 px-3.5 py-2 text-xs font-bold text-white transition hover:brightness-110 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Play size={14} fill="currentColor" />
                        Start
                      </button>
                      <div className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={setting.enabled}
                          aria-label={(setting.enabled ? "Disable " : "Enable ") + app.name}
                          onClick={() => void updateApp(appId, { enabled: !setting.enabled })}
                          disabled={busy !== ""}
                          className={
                            "relative h-7 w-[52px] rounded-full p-1 transition-colors focus:outline-none focus:ring-2 focus:ring-color_6 focus:ring-offset-2 disabled:opacity-50 " +
                            (setting.enabled ? "bg-emerald-600" : "bg-color_3")
                          }
                        >
                          <span className={"block h-5 w-5 rounded-full bg-white shadow-sm transition-transform " + (setting.enabled ? "translate-x-5" : "translate-x-0")} />
                        </button>
                        <span className="text-[10px] font-semibold text-color_5">{setting.enabled ? "Enabled" : "Disabled"}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
