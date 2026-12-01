"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity, AlertTriangle, AppWindow, ArrowLeftRight, ChartNoAxesCombined,
  CheckCircle2, CircleAlert, Database, RefreshCw, ShieldCheck, ToggleLeft, ToggleRight,
} from "lucide-react";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import {
  getActiveProviderSettings,
  getMiniAppRuntimeSettings,
  setDatabaseProviderAvailability,
  updateMiniAppRuntimeSettings,
} from "@/MainApp/data/provider.actions";
import {
  getDatabaseMigrationInventory,
  type DatabaseInventoryItem,
  type DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";
import MigrationStudio from "./MigrationStudio";
import DatabaseUsageView, {
  type DatabaseRequestMetrics,
  type DatabaseUsageResponse,
} from "./DatabaseUsageView";
import {
  calculateDatabaseSize,
  getDatabaseUsageMetrics,
  getUsagePreference,
  updateUsagePreference,
} from "./database-usage.actions";

export const DATABASE_TABS = [
  { id: "database-list", label: "Databases", value: "databases", icon: Database },
  { id: "database-apps", label: "Mini-App Databases", value: "app-databases", icon: AppWindow },
  { id: "database-migration", label: "Data Migration", value: "migration", icon: ArrowLeftRight },
  { id: "database-usage", label: "Usage", value: "usage", icon: ChartNoAxesCombined },
];

const DATABASE_LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite Cloud",
  mongodb: "MongoDB Atlas",
};

type MiniAppSetting = { enabled: boolean; database: DatabaseKey; auth: "local_session" };
function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

type SavedDatabaseSize = {
  estimatedBytes: number | null;
  status?: string;
  records?: number;
};

type SavedDatabaseUsageResponse = {
  ok?: boolean;
  usage?: Record<string, SavedDatabaseSize>;
};

// Show saved storage in familiar units without scanning the provider.
function formatDatabaseBytes(value: number | null | undefined) {
  if (value === null || value === undefined) return "Not calculated";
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

// Give each provider card a quick visual read of its saved database size.
function DatabaseSizeCylinder({
  bytes,
  fillLevel,
  status,
}: {
  bytes: number | null | undefined;
  fillLevel: number;
  status?: string;
}) {
  const ready = bytes !== null && bytes !== undefined;

  return (
    <div
      className="flex w-[112px] shrink-0 flex-col items-center gap-2"
      data-inspector-name="SA-DATABASE-MANAGER-SIZE-CYLINDER"
    >
      <div
        className="relative h-[150px] w-[82px] overflow-hidden rounded-[42px] border-2 border-color_3 bg-color_2/80 shadow-inner"
        role="img"
        aria-label={"Database size " + formatDatabaseBytes(bytes)}
      >
        <div
          className="absolute inset-x-0 bottom-0 rounded-b-[39px]"
          style={{
            height: (ready ? fillLevel : 0) + "%",
            background: "linear-gradient(180deg, #60A5FA 0%, #2563EB 100%)",
            opacity: ready ? 0.88 : 0,
            transition: "height 900ms cubic-bezier(.22,1,.36,1), opacity 300ms ease",
          }}
        >
          <div className="absolute -top-2 left-[-4px] h-4 w-[90px] rounded-[50%] border border-white/40 bg-blue-400" />
        </div>
        <div className="pointer-events-none absolute inset-x-3 top-3 h-1.5 rounded-full bg-white/45" />
        <div className="pointer-events-none absolute bottom-3 left-3 top-7 w-1.5 rounded-full bg-white/20" />
      </div>
      <span className="max-w-full text-center text-[11px] font-bold tabular-nums text-color_4">
        {formatDatabaseBytes(bytes)}
      </span>
      {status === "needs-recalculation" && (
        <span className="text-center text-[9px] leading-tight text-amber-600 dark:text-amber-400">
          Estimate may be stale
        </span>
      )}
    </div>
  );
}

function StatusPill({ children, good = false }: { children: ReactNode; good?: boolean }) {
  return <span className={"inline-flex rounded-full px-2.5 py-1 text-xs font-medium " + (good ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/10 text-amber-700 dark:text-amber-400")}>{children}</span>;
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={"rounded-xl border border-color_3 bg-color_1 p-4 sm:p-5 " + className}>{children}</section>;
}

function Notice({ children, danger = false }: { children: ReactNode; danger?: boolean }) {
  return <div role="alert" className={"flex items-start gap-2 rounded-lg border p-3 text-sm " + (danger ? "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300" : "border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300")}>
    <AlertTriangle size={17} className="mt-0.5 shrink-0"/><div>{children}</div>
  </div>;
}

type Props = {
  activeTab: string;
  onMigrationMonitorChange?: (monitor: ReactNode | null) => void;
};

export function DatabaseManager({ activeTab, onMigrationMonitorChange }: Props) {
  const [inventory, setInventory] = useState<DatabaseInventoryItem[]>([]);
  const [available, setAvailable] = useState<DatabaseKey[]>([]);
  const [activeDatabase, setActiveDatabase] = useState<DatabaseKey>("local-json");
  const [miniApps, setMiniApps] = useState<Record<string, MiniAppSetting>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [testStates, setTestStates] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [databaseSizes, setDatabaseSizes] = useState<Record<string, SavedDatabaseSize>>({});
  const [usage, setUsage] = useState<DatabaseUsageResponse | null>(null);
  const [requestMetrics, setRequestMetrics] = useState<DatabaseRequestMetrics | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [autoCalculate, setAutoCalculate] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const autoStartedRef = useRef(false);

  const refreshCore = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [inventoryResult, providerResult, appResult] = await Promise.all([
        getDatabaseMigrationInventory(),
        getActiveProviderSettings(),
        getMiniAppRuntimeSettings(),
      ]);
      if ("error" in providerResult) throw new Error(providerResult.error);
      if (!appResult.ok) throw new Error(appResult.error);
      setInventory(inventoryResult);
      setAvailable(providerResult.availableDatabases);
      setActiveDatabase(providerResult.database);
      setMiniApps(appResult.settings as Record<string, MiniAppSetting>);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load database settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUsage = useCallback(async () => {
    setUsageLoading(true);
    setError("");
    try {
      const [usageResponse, metricsResponse] = await Promise.all([
        fetch("/api/control-center/database-usage", { cache: "no-store" }).then((response) => response.json() as Promise<DatabaseUsageResponse>),
        getDatabaseUsageMetrics(),
      ]);
      if (!usageResponse.ok) throw new Error(usageResponse.error || "Could not load storage estimates.");
      setUsage(usageResponse);
      if (typeof usageResponse.autoCalculate === "boolean") setAutoCalculate(usageResponse.autoCalculate);
      if (metricsResponse.ok) setRequestMetrics(metricsResponse as DatabaseRequestMetrics);
      else setError(metricsResponse.error || "Could not load request analytics.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load database usage.");
    } finally {
      setUsageLoading(false);
    }
  }, []);

  // Reuse the saved usage snapshot so card refreshes never scan database providers.
  const refreshDatabaseSizes = useCallback(async () => {
    try {
      const response = await fetch("/api/control-center/database-usage", {
        cache: "no-store",
      });
      if (!response.ok) return;

      const snapshot = await response.json() as SavedDatabaseUsageResponse;
      if (snapshot.ok && snapshot.usage) setDatabaseSizes(snapshot.usage);
    } catch {
      // Keep the last known size visible if a background refresh fails.
    }
  }, []);


  useEffect(() => {
    if (activeTab === "databases" || activeTab === "app-databases") void refreshCore();
  }, [activeTab, refreshCore]);
  // Keep the cylinder liquid in step with saved size changes, without extra provider reads.
  useEffect(() => {
    if (activeTab !== "databases") return;
    void refreshDatabaseSizes();
    const interval = window.setInterval(() => {
      void refreshDatabaseSizes();
    }, 10000);

    return () => window.clearInterval(interval);
  }, [activeTab, refreshDatabaseSizes]);


  // Start one background scan when Database Manager first opens. Saved totals
  // are used on later visits; write operations keep those totals up to date.
  useEffect(() => {
    if (activeTab !== "databases" || autoStartedRef.current) return;
    autoStartedRef.current = true;
    void (async () => {
      const preference = await getUsagePreference();
      if (!preference.ok) {
        setError(preference.error);
        return;
      }
      setAutoCalculate(preference.autoCalculate);
      if (!preference.autoCalculate) return;

      // Only build a full baseline when a provider has never been scanned or
      // its saved total is marked stale. Ready totals are simply reused.
      const snapshotResponse = await fetch("/api/control-center/database-usage", { cache: "no-store" });
      const snapshot = await snapshotResponse.json() as DatabaseUsageResponse;
      if (!snapshot.ok) {
        setError(snapshot.error || "Could not check saved database sizes.");
        return;
      }
      const needsScan = Object.values(snapshot.usage ?? {}).some(
        (item) => item.configured && item.status !== "ready"
      );
      if (!needsScan) return;

      setCalculating(true);
      try {
        const result = await calculateDatabaseSize();
        if (!result.ok) setError(result.error);
        else {
          await refreshUsage();
          await refreshDatabaseSizes();
          if (result.errors && Object.keys(result.errors).length) {
            setError("Some databases could not be scanned: " + Object.entries(result.errors).map(([key, message]) => DATABASE_LABELS[key as DatabaseKey] + ": " + message).join(" · "));
          }
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Database size calculation failed.");
      } finally {
        setCalculating(false);
      }
    })();
  }, [activeTab, refreshUsage]);
  useEffect(() => {
    if (activeTab === "usage") void refreshUsage();
  }, [activeTab, refreshUsage]);

  async function changeAutoCalculate(enabled: boolean) {
    const result = await updateUsagePreference(enabled);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setAutoCalculate(enabled);
  }

  async function runManualCalculation() {
    setCalculating(true);
    setError("");
    try {
      const result = await calculateDatabaseSize();
      if (!result.ok) setError(result.error);
      else {
        await refreshUsage();
        await refreshDatabaseSizes();
        if (result.errors && Object.keys(result.errors).length) {
          setError("Some databases could not be scanned: " + Object.entries(result.errors).map(([key, message]) => DATABASE_LABELS[key as DatabaseKey] + ": " + message).join(" · "));
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Database size calculation failed.");
    } finally {
      setCalculating(false);
    }
  }

  async function toggleDatabase(key: DatabaseKey) {
    const enabling = !available.includes(key);
    setBusy(key);
    setError("");
    setNotice("");
    try {
      const response = await setDatabaseProviderAvailability(key, enabling);
      if ("error" in response) throw new Error(response.error);
      setNotice(DATABASE_LABELS[key] + (enabling ? " is now enabled." : " is now disabled. Assigned mini-apps are not switched automatically."));
      await refreshCore();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not change database status.");
    } finally {
      setBusy("");
    }
  }

  async function testDatabase(key: DatabaseKey) {
    setBusy("test:" + key);
    setError("");
    setTestStates((current) => ({ ...current, [key]: { ok: false, message: "Testing connection…" } }));
    try {
      const response = await fetch("/api/control-center/database-health?provider=" + encodeURIComponent(key), { cache: "no-store" });
      const data = await response.json() as { ok?: boolean; error?: string; status?: string; stage?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || "Connection test failed.");
      setTestStates((current) => ({ ...current, [key]: { ok: true, message: "Connection test passed." } }));
      await refreshCore();
    } catch (cause) {
      setTestStates((current) => ({ ...current, [key]: { ok: false, message: cause instanceof Error ? cause.message : "Connection test failed." } }));
    } finally {
      setBusy("");
    }
  }

  async function assignDatabase(appId: string, database: DatabaseKey) {
    setBusy("app:" + appId);
    setError("");
    setNotice("");
    try {
      const response = await updateMiniAppRuntimeSettings(appId, { database });
      if ("error" in response) throw new Error(response.error);
      setMiniApps((current) => ({ ...current, [appId]: response.settings as MiniAppSetting }));
      setNotice((MINI_APP_SWITCHES[appId]?.name ?? appId) + " now uses " + DATABASE_LABELS[database] + ".");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not change this mini-app database.");
    } finally {
      setBusy("");
    }
  }

  const assignedCount = (key: DatabaseKey) =>
    Object.entries(MINI_APP_SWITCHES).filter(([appId]) => (miniApps[appId]?.database ?? activeDatabase) === key).length;

  if (activeTab === "migration") {
    return <div className="space-y-4"><MigrationStudio embedded onMonitorChange={onMigrationMonitorChange} /></div>;
  }

  if (activeTab === "usage") {
    return (
      <DatabaseUsageView
        usage={usage}
        requestMetrics={requestMetrics}
        usageLoading={usageLoading}
        autoCalculate={autoCalculate}
        calculating={calculating}
        error={error}
        onRefresh={() => void refreshUsage()}
        onChangeAutoCalculate={(enabled) => {
          void changeAutoCalculate(enabled);
        }}
        onCalculate={() => void runManualCalculation()}
      />
    );
  }

  if (activeTab === "app-databases") {
    return (
      <div className="space-y-4">
        <div><h2 className="text-lg font-semibold text-color_4">App databases</h2><p className="mt-1 text-sm text-color_5">Choose which database each mini-app uses. The system never switches an app automatically.</p></div>
        {notice && <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
        {error && <Notice danger>{error}</Notice>}
        {loading ? <Panel>Loading mini-app assignments…</Panel> : (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {Object.entries(MINI_APP_SWITCHES).map(([appId, app]) => {
              const setting = miniApps[appId];
              const assigned = setting?.database ?? activeDatabase;
              const availableNow = available.includes(assigned);
              const connected = inventory.find((item) => item.key === assigned)?.connected ?? false;
              const blocked = !availableNow || !connected;
              return (
                <Panel key={appId} className={blocked ? "animate-pulse border-2 border-red-500 motion-reduce:animate-none" : ""}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h3 className="font-semibold text-color_4">{app.name}</h3><p className="mt-1 text-xs text-color_5">{app.description}</p></div>
                    <StatusPill good={!blocked}>{blocked ? "Action needed" : "Ready"}</StatusPill>
                  </div>
                  {blocked && <div className="mt-3"><Notice danger>{!availableNow ? DATABASE_LABELS[assigned] + " is turned off." : DATABASE_LABELS[assigned] + " is not connected."} This mini-app has no working database. Choose another enabled database or turn this one on.</Notice></div>}
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <label className="min-w-0 flex-1"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-color_5">Assigned database</span>
                      <select value={assigned} disabled={busy === "app:" + appId} onChange={(event) => void assignDatabase(appId, event.target.value as DatabaseKey)}
                        className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm text-color_4">
                        {inventory.map((item) => <option key={item.key} value={item.key} disabled={!available.includes(item.key) || !item.connected}>{item.name}{!available.includes(item.key) ? " · disabled" : !item.connected ? " · unavailable" : ""}</option>)}
                      </select>
                    </label>
                    <span className="text-xs text-color_5 sm:pt-5">{busy === "app:" + appId ? "Saving…" : "Saved assignment"}</span>
                  </div>
                </Panel>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold text-color_4">Connected databases</h2><p className="mt-1 text-sm text-color_5">Enable, disable and test the database providers available to this platform.</p></div>
        <button type="button" onClick={refreshCore} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold text-color_4 hover:bg-color_2 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/> Refresh</button>
      </div>
      <div className="rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-xs text-color_5">
        MainApp currently uses <strong className="text-color_4">{DATABASE_LABELS[activeDatabase]}</strong>. That provider cannot be disabled until MainApp is switched to another enabled database.
      </div>
      {notice && <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <Notice danger>{error}</Notice>}
      {loading ? <Panel>Loading database connections…</Panel> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {inventory.map((item) => {
            const enabled = available.includes(item.key);
            const assigned = assignedCount(item.key);
            const test = testStates[item.key];
            const savedSize = databaseSizes[item.key];
            const sizeBytes = savedSize?.estimatedBytes;
            const largestSize = Math.max(
              0,
              ...Object.values(databaseSizes).map((entry) => entry.estimatedBytes ?? 0)
            );
            const largestRecordCount = Math.max(0, ...inventory.map((entry) => entry.recordCount));
            const hasMeasuredSize = typeof sizeBytes === "number" && sizeBytes > 0;
            const hasRecords = item.recordCount > 0;
            const fillLevel = hasMeasuredSize && largestSize > 0
              ? Math.max(18, Math.min(92, 18 + (sizeBytes / largestSize) * 74))
              : hasRecords && largestRecordCount > 0
                ? Math.max(18, Math.min(92, 18 + (item.recordCount / largestRecordCount) * 74))
                : 0;
            const connected = enabled && item.connected;
            const isActive = item.key === activeDatabase;

            return (
              <section
                key={item.key}
                data-inspector-name="SA-DATABASE-PROVIDER-CARD"
                className={
                  "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-color_1 shadow-sm transition " +
                  (isActive
                    ? "border-color_6/50 ring-1 ring-color_6/15"
                    : "border-color_3 hover:border-color_5/60 hover:shadow-md")
                }
              >
                <div className="flex items-start justify-between gap-3 border-b border-color_3 px-4 py-4 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-color_2 text-color_4">
                      <Database size={21} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-color_4">{item.name}</h3>
                      <p className="mt-1 text-xs text-color_5">
                        {item.configured ? item.detail : "Provider credentials are missing."}
                      </p>
                    </div>
                  </div>
                  <StatusPill good={connected}>
                    {!enabled ? "Disabled" : item.connected ? "Connected" : "Not connected"}
                  </StatusPill>
                </div>

                <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
                  <div className="flex items-center gap-4 rounded-xl bg-color_2/70 p-3 sm:gap-5 sm:p-4">
                    <DatabaseSizeCylinder
                      bytes={sizeBytes}
                      fillLevel={fillLevel}
                      status={savedSize?.status}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-color_5">
                        Stored data
                      </p>
                      <p className="mt-1 text-sm font-semibold text-color_4">
                        {formatDatabaseBytes(sizeBytes)}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-color_5">
                        {savedSize?.status === "needs-recalculation"
                          ? "The saved estimate needs a fresh scan."
                          : hasMeasuredSize
                            ? "Saved size estimate · updates as database writes are tracked."
                            : hasRecords
                              ? "Liquid shows detected records until the first size scan."
                              : "A size estimate appears after the first scan."}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-color_3 p-3">
                      <p className="text-[11px] text-color_5">Mini-apps assigned</p>
                      <p className="mt-1 text-2xl font-semibold tabular-nums text-color_4">
                        {assigned}
                      </p>
                    </div>
                    <div className="rounded-xl border border-color_3 p-3">
                      <p className="text-[11px] text-color_5">Records detected</p>
                      <p className="mt-1 text-2xl font-semibold tabular-nums text-color_4">
                        {formatCount(item.recordCount)}
                      </p>
                    </div>
                  </div>

                  {isActive && (
                    <div className="flex items-center gap-2 rounded-lg border border-color_6/30 bg-color_6/5 px-3 py-2 text-xs font-medium text-color_4">
                      <ShieldCheck size={14} className="shrink-0" />
                      Active database for MainApp
                    </div>
                  )}

                  {assigned > 0 && !enabled && (
                    <Notice danger>
                      {assigned} mini-app(s) still point to this database. They remain assigned and show a warning until you manually reassign them.
                    </Notice>
                  )}

                  {test && (
                    <p
                      role="status"
                      className={"flex items-start gap-1.5 text-xs " + (test.ok ? "text-emerald-600" : "text-red-600")}
                    >
                      {test.ok
                        ? <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                        : <CircleAlert size={14} className="mt-0.5 shrink-0" />}
                      {test.message}
                    </p>
                  )}
                </div>

                <div className="mt-auto flex flex-col gap-2 border-t border-color_3 bg-color_2/30 p-4 sm:flex-row sm:p-5">
                  <button
                    type="button"
                    onClick={() => void testDatabase(item.key)}
                    disabled={busy !== "" || !item.configured}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-color_3 bg-color_1 px-3 py-2.5 text-xs font-semibold text-color_4 transition hover:bg-color_2 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Activity size={14} />
                    {busy === "test:" + item.key ? "Testing…" : "Test connection"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleDatabase(item.key)}
                    disabled={busy !== "" || (!item.configured && !enabled) || (!enabled && item.key === activeDatabase)}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-color_6 px-3 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {enabled ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                    {busy === item.key ? "Saving…" : enabled ? "Disable database" : "Enable database"}
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}
      <p className="text-[11px] text-color_5">
        Turning a database off does not move or delete data. Mini-app assignments stay as they are until you change them.
      </p>
    </div>
  );
}
