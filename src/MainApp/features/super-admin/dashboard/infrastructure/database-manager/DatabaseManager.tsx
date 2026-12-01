"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  AppWindow,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Database,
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
import { Databases } from "./databases/Databases";
import { MiniAppDatabases } from "./mini-app-databases/MiniAppDatabases";
import { DataMigration } from "./data-migration/DataMigration";
import DatabaseUsageView, {
  type DatabaseRequestMetrics,
  type DatabaseUsageResponse,
} from "./usage/DatabaseUsageView";
import {
  calculateDatabaseSize,
  getDatabaseUsageMetrics,
  getUsagePreference,
  updateUsagePreference,
} from "./usage/database-usage.actions";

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

type MiniAppSetting = {
  enabled: boolean;
  database: DatabaseKey;
  auth: "local_session";
};

type SavedDatabaseSize = {
  estimatedBytes: number | null;
  status?: string;
  records?: number;
};

type SavedDatabaseUsageResponse = {
  ok?: boolean;
  usage?: Record<string, SavedDatabaseSize>;
  byApp?: Array<{
    database: DatabaseKey;
    appId: string;
    bytes: number;
    records: number;
  }>;
};

type Props = {
  activeTab: string;
  onMigrationMonitorChange?: (monitor: ReactNode | null) => void;
};

// Keep shared data and actions here; each tab's screen lives in its own folder.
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
  const [miniAppUsage, setMiniAppUsage] = useState<
    NonNullable<SavedDatabaseUsageResponse["byApp"]>
  >([]);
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
      if (snapshot.ok && snapshot.byApp) setMiniAppUsage(snapshot.byApp);
    } catch {
      // Keep the last known size visible if a background refresh fails.
    }
  }, []);


  useEffect(() => {
    if (activeTab === "databases" || activeTab === "app-databases") void refreshCore();
  }, [activeTab, refreshCore]);
  // Keep storage bars current without scanning the database again.
  useEffect(() => {
    if (activeTab !== "databases" && activeTab !== "app-databases") return;
    void refreshDatabaseSizes();
    const interval = window.setInterval(() => {
      void refreshDatabaseSizes();
    }, 10000);

    return () => window.clearInterval(interval);
  }, [activeTab, refreshDatabaseSizes]);


  // Start one background scan when Database Manager first opens. Saved totals
  // are used on later visits; write operations keep those totals up to date.
  useEffect(() => {
    if (
      (activeTab !== "databases" && activeTab !== "app-databases") ||
      autoStartedRef.current
    ) return;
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
        const result = await calculateDatabaseSize({ onlyNeedsCalculation: true });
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
  }, [activeTab, refreshDatabaseSizes, refreshUsage]);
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
      // Update the provider switch in place; keep the current page mounted.
      setAvailable(response.availableDatabases);
      setNotice(
        DATABASE_LABELS[key] +
          (enabling
            ? " is now enabled."
            : " is now disabled. Assigned mini-apps are not switched automatically."),
      );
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
      setTestStates((current) => ({
        ...current,
        [key]: { ok: true, message: "Connection test passed." },
      }));
      // Keep the tested provider's live status in sync without reloading every card.
      setInventory((current) =>
        current.map((item) =>
          item.key === key
            ? { ...item, connected: true, detail: "Connection verified" }
            : item,
        ),
      );
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Connection test failed.";
      setTestStates((current) => ({
        ...current,
        [key]: { ok: false, message },
      }));
      // Mark only this provider as disconnected; leave the rest of the view alone.
      setInventory((current) =>
        current.map((item) =>
          item.key === key
            ? { ...item, connected: false, detail: message }
            : item,
        ),
      );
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
    return <DataMigration onMonitorChange={onMigrationMonitorChange} />;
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
        onChangeAutoCalculate={(enabled) => void changeAutoCalculate(enabled)}
        onCalculate={() => void runManualCalculation()}
      />
    );
  }

  if (activeTab === "app-databases") {
    return (
      <MiniAppDatabases
        inventory={inventory}
        available={available}
        activeDatabase={activeDatabase}
        miniApps={miniApps}
        appUsage={miniAppUsage}
        databaseSizes={databaseSizes}
        loading={loading}
        busy={busy}
        error={error}
        notice={notice}
        onAssign={(appId, database) => void assignDatabase(appId, database)}
        onDismissNotice={() => setNotice("")}
        onDismissError={() => setError("")}
      />
    );
  }

  return (
    <Databases
      inventory={inventory}
      available={available}
      activeDatabase={activeDatabase}
      databaseSizes={databaseSizes}
      loading={loading}
      busy={busy}
      error={error}
      notice={notice}
      testStates={testStates}
      onRefresh={() => void refreshCore()}
      onToggle={(key) => void toggleDatabase(key)}
      onTest={(key) => void testDatabase(key)}
      onDismissNotice={() => setNotice("")}
      onDismissError={() => setError("")}
      onDismissTest={(key) =>
        setTestStates((current) => {
          const next = { ...current };
          delete next[key];
          return next;
        })
      }
      assignedCount={assignedCount}
    />
  );
}
