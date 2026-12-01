"use client";

import {
  Activity, CheckCircle2, CircleAlert, Power, PowerOff,
  RefreshCw, ShieldCheck,
} from "lucide-react";
import type {
  DatabaseInventoryItem,
  DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";
import { Notice, Panel, StatusPill } from "../shared/DatabaseManagerUI";

type SavedDatabaseSize = {
  estimatedBytes: number | null;
  status?: string;
  records?: number;
};

type Props = {
  inventory: DatabaseInventoryItem[];
  available: DatabaseKey[];
  activeDatabase: DatabaseKey;
  databaseSizes: Record<string, SavedDatabaseSize>;
  loading: boolean;
  busy: string;
  error: string;
  notice: string;
  testStates: Record<string, { ok: boolean; message: string }>;
  onRefresh: () => void;
  onToggle: (key: DatabaseKey) => void;
  onTest: (key: DatabaseKey) => void;
  assignedCount: (key: DatabaseKey) => number;
};

const DATABASE_LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite Cloud",
  mongodb: "MongoDB Atlas",
};

// Show saved storage in familiar units without starting another database scan.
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

// Keep the one storage cylinder and its saved size together.
function DatabaseSizeCylinder({ bytes, fillLevel }: {
  bytes: number | null | undefined;
  fillLevel: number;
}) {
  const ready = bytes !== null && bytes !== undefined;
  return (
    <div className="flex w-[76px] shrink-0 flex-col items-center"
      data-inspector-name="SA-DATABASE-STORAGE-CYLINDER">
      <div className="relative h-[145px] w-[66px] overflow-hidden rounded-[50%] border-[5px] border-white bg-[#202020] sm:h-[180px] sm:w-[82px]"
        role="img" aria-label={"Database size " + formatDatabaseBytes(bytes)}>
        <div className="absolute inset-x-0 bottom-0 rounded-b-[50%] bg-[#08BBD2] transition-all duration-700 ease-in-out"
          style={{ height: (ready ? fillLevel : 0) + "%", opacity: ready ? 1 : 0 }} />
        {ready && fillLevel > 0 && (
          <div className="absolute left-1 right-1 h-[7px] rounded-[50%] bg-cyan-300"
            style={{ bottom: fillLevel + "%", transform: "translateY(50%)" }} />
        )}
      </div>
      <span className="mt-3 whitespace-nowrap text-center text-2xl font-semibold leading-none tracking-tight text-[#08BBD2] sm:text-3xl">
        {formatDatabaseBytes(bytes)}
      </span>
    </div>
  );
}

function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

// Show provider status and actions without mixing in the other database tabs.
export function Databases(props: Props) {
  const {
    inventory, available, activeDatabase, databaseSizes, loading, busy,
    error, notice, testStates, onRefresh, onToggle, onTest, assignedCount,
  } = props;
  const largestSize = Math.max(
    0, ...Object.values(databaseSizes).map((entry) => entry.estimatedBytes ?? 0)
  );

  return (
    <div className="space-y-4" data-inspector-name="SA-DATABASE-MANAGER-DATABASES-VIEW">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-color_4">Connected databases</h2>
          <p className="mt-1 text-sm text-color_5">
            Enable, disable and test the database providers available to this platform.
          </p>
        </div>
        <button type="button" onClick={onRefresh} disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold text-color_4 hover:bg-color_2 disabled:opacity-50">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-xs text-color_5">
        MainApp currently uses <strong className="text-color_4">{DATABASE_LABELS[activeDatabase]}</strong>.
        That provider cannot be disabled until MainApp is switched to another enabled database.
      </div>
      {notice && <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <Notice danger>{error}</Notice>}

      {loading ? <Panel>Loading database connections…</Panel> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {inventory.map((item) => {
            const enabled = available.includes(item.key);
            const assigned = assignedCount(item.key);
            const test = testStates[item.key];
            const sizeBytes = databaseSizes[item.key]?.estimatedBytes;
            const fillLevel = sizeBytes === null || sizeBytes === undefined || sizeBytes <= 0 || largestSize <= 0
              ? 0 : Math.max(12, Math.min(88, 12 + (sizeBytes / largestSize) * 76));
            const connected = enabled && item.connected;
            const isActive = item.key === activeDatabase;
            return (
              <section key={item.key} data-inspector-name="SA-DATABASE-PROVIDER-CARD"
                className={"w-full min-w-0 max-w-[580px] rounded-lg border-[3px] border-white bg-[#202020] p-4 text-white shadow-sm sm:p-5 " + (isActive ? "ring-1 ring-color_6/40" : "")}>
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_76px] gap-3 sm:grid-cols-[minmax(0,1fr)_96px] sm:gap-5">
                  <div className="flex min-w-0 flex-col justify-between gap-5">
                    <div className="min-w-0">
                      <h3 className="break-words text-3xl font-semibold leading-[1.05] tracking-tight text-white sm:text-4xl">{item.name}</h3>
                      <div className="mt-5 space-y-2 sm:mt-7">
                        <p className="text-sm font-semibold text-white sm:text-base">{assigned} mini apps connected</p>
                        <p className="text-sm font-medium text-slate-200">{formatCount(item.recordCount)} records</p>
                      </div>
                    </div>
                    <div className="flex items-end gap-4 sm:gap-6">
                      <button type="button" onClick={() => onTest(item.key)}
                        disabled={busy !== "" || !item.configured} aria-label="Test database connection"
                        className="group/test flex min-h-[76px] min-w-0 flex-col items-center gap-2 rounded-lg text-white transition hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white transition group-hover/test:border-cyan-300"><Activity size={23} /></span>
                        <span className="whitespace-nowrap text-[11px] font-semibold sm:text-xs">{busy === "test:" + item.key ? "Testing..." : "Test Connection"}</span>
                      </button>
                      <button type="button" onClick={() => onToggle(item.key)}
                        disabled={busy !== "" || (!item.configured && !enabled) || (!enabled && isActive)}
                        aria-label={enabled ? "Disable database" : "Enable database"} aria-pressed={enabled}
                        className="group/power flex min-h-[76px] min-w-0 flex-col items-center gap-2 rounded-lg text-white transition hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white bg-white text-[#202020] transition group-hover/power:border-cyan-300">
                          {enabled ? <Power size={23} /> : <PowerOff size={23} />}
                        </span>
                        <span className="whitespace-nowrap text-[11px] font-semibold sm:text-xs">{busy === item.key ? "Saving..." : "Power " + (enabled ? "ON" : "OFF")}</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-col items-center">
                    <div className="flex w-full justify-end">
                      <StatusPill good={connected}>{!enabled ? "Disabled" : item.connected ? "Connected" : "Not connected"}</StatusPill>
                    </div>
                    <div className="mt-3 flex flex-1 items-start justify-center">
                      <DatabaseSizeCylinder bytes={sizeBytes} fillLevel={fillLevel} />
                    </div>
                  </div>
                </div>
                {(isActive || (assigned > 0 && !enabled) || test) && (
                  <div className="mt-3 space-y-2 border-t border-white/20 pt-3">
                    {isActive && <p className="flex items-center gap-2 text-xs font-medium text-white"><ShieldCheck size={14} className="shrink-0" />Active database for MainApp</p>}
                    {assigned > 0 && !enabled && <Notice danger>{assigned} mini-app(s) still point to this database. They remain assigned until you manually reassign them.</Notice>}
                    {test && <p role="status" className={"flex items-start gap-1.5 text-xs " + (test.ok ? "text-emerald-300" : "text-red-300")}>
                      {test.ok ? <CheckCircle2 size={14} className="mt-0.5 shrink-0" /> : <CircleAlert size={14} className="mt-0.5 shrink-0" />}{test.message}
                    </p>}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
      <p className="text-[11px] text-color_5">Turning a database off does not move or delete data. Mini-app assignments stay as they are until you change them.</p>
    </div>
  );
}
