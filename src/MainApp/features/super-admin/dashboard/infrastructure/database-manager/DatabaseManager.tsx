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
type UsageResponse = {
  ok: boolean;
  usage?: Record<string, {
    configured: boolean; enabled: boolean; bytes: number | null;
    estimatedBytes: number | null; records: number; collections: number; calculatedAt?: number | null; updatedAt?: number | null; status?: string; note: string;
  }>;
  byApp?: Array<{ database: DatabaseKey; appId: string; bytes: number; records: number }>;
  note?: string;
  autoCalculate?: boolean;
  error?: string;
};
type RequestMetrics = {
  ok: boolean;
  total: number;
  successful: number;
  failed: number;
  averageMs: number;
  series: Array<{ hour: string; total: number; counts: Record<DatabaseKey, number> }>;
  byDatabase: Record<DatabaseKey, { total: number; successful: number; failed: number; averageMs: number }>;
  byOperation: Record<"read" | "create" | "update" | "delete", number>;
  byApp: Array<{ appId: string; total: number }>;
  note: string;
};

function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

function formatBytes(value: number | null | undefined) {
  if (value === null || value === undefined) return "Not available";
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
  onMigrationConfirmControlChange?: (control: ReactNode | null) => void;
};

export function DatabaseManager({ activeTab, onMigrationMonitorChange, onMigrationConfirmControlChange }: Props) {
  const [inventory, setInventory] = useState<DatabaseInventoryItem[]>([]);
  const [available, setAvailable] = useState<DatabaseKey[]>([]);
  const [activeDatabase, setActiveDatabase] = useState<DatabaseKey>("local-json");
  const [miniApps, setMiniApps] = useState<Record<string, MiniAppSetting>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [testStates, setTestStates] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [requestMetrics, setRequestMetrics] = useState<RequestMetrics | null>(null);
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
        fetch("/api/control-center/database-usage", { cache: "no-store" }).then((response) => response.json() as Promise<UsageResponse>),
        getDatabaseUsageMetrics(),
      ]);
      if (!usageResponse.ok) throw new Error(usageResponse.error || "Could not load storage estimates.");
      setUsage(usageResponse);
      if (typeof usageResponse.autoCalculate === "boolean") setAutoCalculate(usageResponse.autoCalculate);
      if (metricsResponse.ok) setRequestMetrics(metricsResponse as unknown as RequestMetrics);
      else setError(metricsResponse.error || "Could not load request analytics.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load database usage.");
    } finally {
      setUsageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "databases" || activeTab === "app-databases") void refreshCore();
  }, [activeTab, refreshCore]);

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
      const snapshot = await snapshotResponse.json() as UsageResponse;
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
    return <div className="space-y-4"><MigrationStudio embedded onMonitorChange={onMigrationMonitorChange} onConfirmControlChange={onMigrationConfirmControlChange} /></div>;
  }

  if (activeTab === "usage") {
    const usageRows = usage?.usage ? Object.entries(usage.usage) as Array<[DatabaseKey, NonNullable<UsageResponse["usage"]>[string]]> : [];
    const series = requestMetrics?.series ?? [];
    const maxRequests = Math.max(1, ...series.map((item) => item.total));
    const legend = [
      { key: "local-json", label: "Local JSON", className: "bg-sky-500" },
      { key: "appwrite", label: "Appwrite", className: "bg-violet-500" },
      { key: "mongodb", label: "MongoDB", className: "bg-emerald-500" },
    ] as const;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold text-color_4">Database usage</h2><p className="mt-1 text-sm text-color_5">See storage estimates and database requests.</p></div>
          <button type="button" onClick={refreshUsage} disabled={usageLoading} className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold text-color_4 hover:bg-color_2 disabled:opacity-50"><RefreshCw size={14} className={usageLoading ? "animate-spin" : ""}/> Refresh</button>
        </div>
        {error && <Notice danger>{error}</Notice>}

        <Panel>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold text-color_4">Automatic size calculation</h3>
              <p className="mt-1 text-xs text-color_5">Create a baseline for new or stale databases when Database Manager opens. Saved totals update after writes.</p>
            </div>
            <button type="button" role="switch" aria-checked={autoCalculate} onClick={() => void changeAutoCalculate(!autoCalculate)}
              className={"inline-flex min-w-24 items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition " + (autoCalculate ? "bg-emerald-600 text-white" : "bg-color_2 text-color_5 border border-color_3")}>
              {autoCalculate ? <ToggleRight size={16}/> : <ToggleLeft size={16}/>}{autoCalculate ? "ON" : "OFF"}
            </button>
          </div>
          {calculating ? <p role="status" className="mt-3 flex items-center gap-2 text-xs text-color_5"><RefreshCw size={14} className="animate-spin"/>Scanning connected databases… You can keep using the other tabs.</p> : !autoCalculate ? (
            <button type="button" onClick={() => void runManualCalculation()} disabled={calculating}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-color_6 bg-color_6 px-4 py-3 text-sm font-semibold text-white shadow-[0_5px_0_rgba(0,0,0,0.22)] transition-all duration-150 hover:brightness-110 active:translate-y-1 active:shadow-[0_1px_0_rgba(0,0,0,0.22)] disabled:cursor-not-allowed disabled:opacity-60">
              <Database size={17}/> Calculate database size
            </button>
          ) : <p className="mt-3 text-xs text-color_5">Automatic calculation is enabled. Saved database totals are reused until a full recalculation is needed.</p>}
        </Panel>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Requests · 24 hours", value: formatCount(requestMetrics?.total ?? 0), detail: "Saved shared-adapter operations" },
            { label: "Successful requests", value: formatCount(requestMetrics?.successful ?? 0), detail: "Database calls completed" },
            { label: "Failed requests", value: formatCount(requestMetrics?.failed ?? 0), detail: "Database calls that failed" },
            { label: "Average response", value: (requestMetrics?.averageMs ?? 0) + " ms", detail: "Average database call time" },
          ].map((item) => <Panel key={item.label}><p className="text-xs text-color_5">{item.label}</p><p className="mt-2 text-2xl font-semibold text-color_4">{item.value}</p><p className="mt-1 text-xs text-color_5">{item.detail}</p></Panel>)}
        </div>

        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-semibold text-color_4">Database requests</h3><p className="mt-1 text-xs text-color_5">Requests grouped by hour for the last 24 hours.</p></div>
            <div className="flex flex-wrap gap-3">{legend.map((item) => <span key={item.key} className="inline-flex items-center gap-1.5 text-[11px] text-color_5"><span className={"h-2.5 w-2.5 rounded-sm " + item.className}/>{item.label}</span>)}</div>
          </div>
          {series.some((item) => item.total > 0) ? (
            <div className="mt-5">
              <div className="flex h-44 items-end gap-1 border-b border-color_3 pb-2">
                {series.map((item, index) => (
                  <div key={index} className="flex h-full min-w-0 flex-1 items-end justify-center gap-px" title={item.hour + ": " + item.total + " requests"}>
                    {legend.map((provider) => {
                      const count = item.counts[provider.key];
                      const height = count ? Math.max(4, (count / maxRequests) * 100) : 0;
                      return <div key={provider.key} className={"w-full max-w-3 rounded-t-sm " + provider.className} style={{ height: height + "%" }} />;
                    })}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-color_5"><span>{series[0]?.hour}</span><span>{series[6]?.hour}</span><span>{series[12]?.hour}</span><span>{series[18]?.hour}</span><span>{series[23]?.hour}</span></div>
            </div>
          ) : <div className="mt-5 rounded-lg border border-dashed border-color_3 p-8 text-center text-sm text-color_5"><Activity className="mx-auto mb-2" size={22}/>No database requests have been recorded in the last 24 hours.</div>}
          <p className="mt-3 text-[11px] text-color_5">{requestMetrics?.note ?? "Request history is saved by the shared server adapter."}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[440px] text-left text-xs">
              <thead className="border-b border-color_3 text-color_5"><tr><th className="py-2 pr-3">Database</th><th className="py-2 pr-3">Requests</th><th className="py-2 pr-3">Failed</th><th className="py-2">Avg. time</th></tr></thead>
              <tbody>{(["local-json", "appwrite", "mongodb"] as const).map((key) => {
                const item = requestMetrics?.byDatabase[key];
                return <tr key={key} className="border-b border-color_3 last:border-0"><td className="py-2 pr-3">{DATABASE_LABELS[key]}</td><td className="py-2 pr-3">{formatCount(item?.total ?? 0)}</td><td className="py-2 pr-3">{formatCount(item?.failed ?? 0)}</td><td className="py-2">{item?.averageMs ?? 0} ms</td></tr>;
              })}</tbody>
            </table>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["read", "create", "update", "delete"] as const).map((operation) => (
              <div key={operation} className="rounded-lg bg-color_2 p-3">
                <p className="text-[11px] capitalize text-color_5">{operation} operations</p>
                <p className="mt-1 text-lg font-semibold text-color_4">{formatCount(requestMetrics?.byOperation?.[operation] ?? 0)}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <h3 className="font-semibold text-color_4">Storage by database</h3>
          <p className="mt-1 text-xs text-color_5">Estimated size of record data across every collection the connected adapter can read.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
            {usageRows.map(([key, item]) => (
              <div key={key} className="rounded-lg border border-color_3 p-3">
                <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-color_4">{DATABASE_LABELS[key]}</span><StatusPill good={item.enabled && item.configured}>{!item.configured ? "Not configured" : item.enabled ? "Enabled" : "Disabled"}</StatusPill></div>
                <p className="mt-3 text-xs text-color_5">Estimated database data size</p><p className="text-xl font-semibold text-color_4">{formatBytes(item.estimatedBytes)}</p>
                <p className="mt-2 text-[11px] text-color_5">{formatCount(item.records)} records · {formatCount(item.collections)} collections</p>
                <p className="mt-1 text-[11px] text-color_5">{item.calculatedAt ? "Last full scan: " + new Date(item.calculatedAt).toLocaleString() : "Not calculated yet"}</p>
                {item.updatedAt && item.updatedAt !== item.calculatedAt && <p className="mt-1 text-[11px] text-color_5">Size updated: {new Date(item.updatedAt).toLocaleString()}</p>}
                <p className="mt-2 text-[11px] leading-5 text-color_5">{item.note}</p>
              </div>
            ))}
          </div>
          {usage?.byApp && usage.byApp.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <h4 className="mb-2 text-sm font-semibold text-color_4">Record data by mini-app</h4>
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="border-b border-color_3 text-color_5"><tr><th className="py-2 pr-3">Mini-app</th><th className="py-2 pr-3">Database</th><th className="py-2 pr-3">Records</th><th className="py-2">Estimated size</th></tr></thead>
                <tbody>{usage.byApp.map((item) => <tr key={item.appId} className="border-b border-color_3 last:border-0"><td className="py-2 pr-3">{MINI_APP_SWITCHES[item.appId]?.name ?? "MainApp"}</td><td className="py-2 pr-3">{DATABASE_LABELS[item.database]}</td><td className="py-2 pr-3">{formatCount(item.records)}</td><td className="py-2">{formatBytes(item.bytes)}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[11px] text-color_5">{usage?.note}</p>
        </Panel>
      </div>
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
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {inventory.map((item) => {
            const enabled = available.includes(item.key);
            const assigned = assignedCount(item.key);
            const test = testStates[item.key];
            return (
              <Panel key={item.key}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="rounded-lg bg-color_2 p-2 text-color_5"><Database size={20}/></span>
                    <div><h3 className="font-semibold text-color_4">{item.name}</h3><p className="mt-1 text-xs text-color_5">{item.configured ? item.detail : "Provider credentials are missing."}</p></div>
                  </div>
                  <StatusPill good={enabled && item.connected}>{!enabled ? "Disabled" : item.connected ? "Connected" : "Not connected"}</StatusPill>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-color_2 p-3">
                  <div><p className="text-[11px] text-color_5">Mini-apps assigned</p><p className="mt-1 text-lg font-semibold text-color_4">{assigned}</p></div>
                  <div><p className="text-[11px] text-color_5">Records detected</p><p className="mt-1 text-lg font-semibold text-color_4">{formatCount(item.recordCount)}</p></div>
                </div>
                {assigned > 0 && !enabled && <div className="mt-3"><Notice danger>{assigned} mini-app(s) still point to this database. They remain assigned and show a warning until you manually reassign them.</Notice></div>}
                {test && <p className={"mt-3 text-xs " + (test.ok ? "text-emerald-600" : "text-red-600")}>{test.ok ? <CheckCircle2 size={14} className="mr-1 inline"/> : <CircleAlert size={14} className="mr-1 inline"/>}{test.message}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void testDatabase(item.key)} disabled={busy !== "" || !item.configured}
                    className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold text-color_4 hover:bg-color_2 disabled:opacity-40">
                    <Activity size={14}/>{busy === "test:" + item.key ? "Testing…" : "Test connection"}
                  </button>
                  <button type="button" onClick={() => void toggleDatabase(item.key)} disabled={busy !== "" || (!item.configured && !enabled) || (!enabled && item.key === activeDatabase)}
                    className="inline-flex items-center gap-2 rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                    {enabled ? <ToggleRight size={15}/> : <ToggleLeft size={15}/>}
                    {busy === item.key ? "Saving…" : enabled ? "Turn off" : "Turn on"}
                  </button>
                </div>
                {item.key === activeDatabase && <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-color_5"><ShieldCheck size={12}/> Active MainApp database</p>}
              </Panel>
            );
          })}
        </div>
      )}
      <p className="text-[11px] text-color_5">Turning a database off does not move or delete data. Mini-app assignments stay as they are until you change them.</p>
    </div>
  );
}
