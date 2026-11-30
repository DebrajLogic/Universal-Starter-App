"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Copy,
  Database,
  LoaderCircle,
  RefreshCw,
  Trash2,
  XCircle,
  X,
} from "lucide-react";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import {
  getDatabaseMigrationInventory,
  type DatabaseInventoryItem,
  type DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";
import {
  runManagedDatabaseOperation,
  type ManagedDatabaseOperationResult,
  type ManagedMigrationMode,
} from "@/MainApp/features/super-admin/dashboard/infrastructure/database-manager/database-migration.actions";

const ACTIONS: Array<{
  id: ManagedMigrationMode;
  label: string;
  color: string;
  soft: string;
  ink: string;
  icon: typeof Copy;
}> = [
  { id: "copy", label: "Copy", color: "#16A34A", soft: "#DCFCE7", ink: "#166534", icon: Copy },
  { id: "move", label: "Move", color: "#2563EB", soft: "#DBEAFE", ink: "#1E40AF", icon: ArrowLeftRight },
  { id: "update", label: "Update", color: "#D97706", soft: "#FEF3C7", ink: "#92400E", icon: RefreshCw },
  { id: "delete", label: "Delete", color: "#DC2626", soft: "#FEE2E2", ink: "#991B1B", icon: Trash2 },
];

const LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite",
  mongodb: "MongoDB",
};

function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

type Props = { embedded?: boolean };

export default function DatabaseMigrationStudio({ embedded = false }: Props) {
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement>(null);
  const [inventory, setInventory] = useState<DatabaseInventoryItem[]>([]);
  const [source, setSource] = useState<DatabaseKey | "">("");
  const [targets, setTargets] = useState<DatabaseKey[]>([]);
  const [mode, setMode] = useState<ManagedMigrationMode>("copy");
  const [scopeType, setScopeType] = useState<"all" | "app">("all");
  const [appId, setAppId] = useState(Object.keys(MINI_APP_SWITCHES)[0] ?? "");
  const [switchActive, setSwitchActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ManagedDatabaseOperationResult | null>(null);
  const [dragPercent, setDragPercent] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  const [showMobileMonitor, setShowMobileMonitor] = useState(false);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setInventory(await getDatabaseMigrationInventory());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not check database adapters.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  const sourceInfo = inventory.find((item) => item.key === source);
  const targetInfos = targets.map((key) => inventory.find((item) => item.key === key)).filter(Boolean) as DatabaseInventoryItem[];
  const selectedAction = ACTIONS.find((item) => item.id === mode) ?? ACTIONS[0];
  const selectedIndex = ACTIONS.findIndex((item) => item.id === mode);
  const canRun = Boolean(
    source && sourceInfo?.connected &&
    (mode === "delete" || (
      targets.length > 0 &&
      targetInfos.length === targets.length &&
      targetInfos.every((item) => item.connected)
    )) &&
    (scopeType === "all" || appId) && !busy && !loading
  );

  function chooseSource(value: string) {
    const nextSource = value as DatabaseKey | "";
    setSource(nextSource);
    if (nextSource) setTargets((current) => current.filter((key) => key !== nextSource));
    setDragPercent(0);
    setResult(null);
  }

  function toggleTarget(key: DatabaseKey, checked: boolean) {
    setTargets((current) => {
      if (!checked) return current.filter((item) => item !== key);
      if (key === source || current.includes(key) || current.length >= 2) return current;
      return [...current, key];
    });
    setDragPercent(0);
    setResult(null);
  }

  async function activateTransfer() {
    if (!canRun || !source) return;
    setError("");
    setResult(null);
    setBusy(true);
    setShowMobileMonitor(true);
    setDragPercent(0);
    try {
      const response = await runManagedDatabaseOperation({
        sourceKey: source,
        targetKeys: mode === "delete" ? [] : targets,
        mode,
        scope: scopeType === "all" ? { type: "all" } : { type: "app", appId },
        switchActive: switchActive && mode !== "delete" && targets.length === 1,
      });
      setResult(response);
      if (!response.ok) setError(response.error || "The operation stopped. Review the collection results.");
      if (response.ok) {
        await refresh();
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Database operation failed.");
    } finally {
      setBusy(false);
    }
  }

  function updateDragFromPointer(clientX: number) {
    const bounds = trackRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setTrackWidth(bounds.width);
    const handleWidth = 48;
    const usableWidth = Math.max(1, bounds.width - handleWidth - 8);
    const next = Math.min(100, Math.max(0, ((clientX - bounds.left - handleWidth / 2 - 4) / usableWidth) * 100));
    setDragPercent(next);
  }

  function finishDrag() {
    if (dragPercent >= 92 && canRun) {
      setDragPercent(100);
      void activateTransfer();
    } else {
      setDragPercent(0);
    }
  }

  const completedCount = result?.results.reduce((sum, item) => sum + item.transferredCount, 0) ?? 0;
  const failedCollections = result?.results.filter((item) => item.status === "failed") ?? [];
  const completedCollections = result?.results.filter((item) => item.status !== "failed") ?? [];
  const hasPartialResult = Boolean(result && !result.ok && completedCollections.length > 0);
  const operationLabel = mode === "delete" ? "delete" : mode;
  const resultScope = result?.scope;
  const scopeLabel = resultScope?.type === "all"
    ? "Full database"
    : resultScope?.type === "app"
      ? (MINI_APP_SWITCHES[resultScope.appId]?.name ?? resultScope.appId)
      : scopeType === "all" ? "Full database" : (MINI_APP_SWITCHES[appId]?.name ?? appId);
  const resultMessage = result?.ok
    ? mode === "delete"
      ? "The selected source data has been deleted and verified."
      : mode === "move"
        ? "The destination was verified and the source cleanup is complete."
        : mode === "update"
          ? "Matching destination records were updated. Destination-only records remain."
          : "Your data has been copied. The original source data remains untouched."
    : result
      ? mode === "move"
        ? "The move stopped before it could finish. Check each collection before retrying."
        : "The operation stopped. Some earlier collections may already have changed."
      : error;

  const monitor = (
    <aside className="min-w-0 bg-color_1 p-4 sm:p-5 lg:h-full lg:min-h-[620px] lg:border-l lg:border-color_3 lg:p-6" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-color_5">Live status</p>
          <h2 className="mt-1 text-base font-semibold text-color_4">Migration monitor</h2>
        </div>
        <div className="flex items-center gap-2">
          {busy
            ? <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">Running</span>
            : result?.ok
              ? <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Completed</span>
              : result || error
                ? <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-600 dark:text-red-400">Needs attention</span>
                : <span className="rounded-full bg-color_3 px-2.5 py-1 text-[11px] font-medium text-color_5">Ready</span>}
          {!busy && (result || error) && <button type="button" onClick={() => { setResult(null); setError(""); }} aria-label="Dismiss migration result" title="Dismiss result" className="rounded-lg p-1.5 text-color_5 transition hover:bg-color_3 hover:text-color_4"><X size={15}/></button>}
        </div>
      </div>

      <div className="my-5 border-t border-color_3" />

      <div className="flex flex-col items-center gap-2 py-5 text-center">
        {busy ? (
          <LoaderCircle size={52} strokeWidth={1.6} className="animate-spin text-blue-500" />
        ) : result?.ok ? (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><Check size={34}/></div>
        ) : result || error ? (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10 text-red-600"><XCircle size={36}/></div>
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-color_3 text-color_5"><Database size={28}/></div>
        )}
        <h3 className="text-base font-semibold text-color_4">
          {busy ? "Copying data" : result?.ok ? "Operation successful" : hasPartialResult ? "Partially completed" : result || error ? "Operation needs attention" : "Ready when you are"}
        </h3>
        <p className="max-w-xs text-xs leading-5 text-color_5">
          {busy
            ? "Please wait while the database operation finishes. The final result appears here."
            : resultMessage || "Set up your migration and slide to confirm. The operation status appears here."}
        </p>
      </div>

      {busy && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-blue-500/5 px-3 py-2.5 text-xs text-blue-600 dark:text-blue-400">
          <LoaderCircle size={14} className="animate-spin shrink-0"/> Operation is running. Waiting for the database to finish…
        </div>
      )}

      {(busy || result || error) && (
        <>
          <div className="border-t border-color_3 pt-4">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-color_5">Operation details</p>
            {[
              ["Action", ACTIONS.find((item) => item.id === (result?.mode ?? mode))?.label ?? selectedAction.label],
              ["Source", LABELS[result?.sourceKey ?? source as DatabaseKey] ?? "Not selected"],
              ["Destination", (result?.targetKeys ?? targets).map((key) => LABELS[key]).join(", ") || "Not required"],
              ["Data scope", scopeLabel],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-3 py-2 text-xs">
                <span className="text-color_5">{label}</span><span className="text-right font-medium text-color_4">{value}</span>
              </div>
            ))}
          </div>
          {result && (
            <div className="mt-3 border-t border-color_3 pt-4">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-color_5">Record summary</p>
              <div className="flex items-center justify-between py-1.5 text-xs"><span className="text-color_5">Records processed</span><strong className="text-color_4">{formatCount(completedCount)}</strong></div>
              <div className="flex items-center justify-between py-1.5 text-xs"><span className="text-color_5">Collections completed</span><strong className="text-color_4">{formatCount(completedCollections.length)}</strong></div>
              <div className="flex items-center justify-between py-1.5 text-xs"><span className="text-color_5">Collections failed</span><strong className={failedCollections.length ? "text-red-600" : "text-color_4"}>{formatCount(failedCollections.length)}</strong></div>
              <div className="mt-3 space-y-2">
                {result.results.map((item) => (
                  <div key={item.collection} className="rounded-lg border border-color_3 p-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 truncate font-medium text-color_4">{item.collection}</span>
                      <span className={item.status === "failed" ? "shrink-0 text-red-600" : "shrink-0 text-emerald-600"}>{item.status === "failed" ? "Failed" : "Done"}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-color_5">{formatCount(item.transferredCount)} records{item.message ? " · " + item.message : ""}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {error && (
            <div role="alert" className="mt-3 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-700 dark:text-red-300">
              <div className="mb-1 flex items-center gap-2 font-semibold"><CircleAlert size={14}/> Error details</div>{error}
            </div>
          )}
        </>
      )}

      {!busy && (result || error) && (
        <div className="mt-4 flex items-center gap-2 text-[11px] text-color_5"><Clock3 size={13}/> Result stays here until you dismiss it or start another operation.</div>
      )}
    </aside>
  );
  return (
    <main className={embedded ? "w-full text-color_4" : "min-h-screen bg-color_1 px-3 py-5 text-color_4 sm:px-6 sm:py-8"}>
      <style jsx>{`
        @keyframes migration-liquid-settle {
          0% { transform: scaleX(.94); }
          38% { transform: scaleX(1.12); }
          72% { transform: scaleX(.97); }
          100% { transform: scaleX(1); }
        }
        .migration-liquid { animation: migration-liquid-settle 520ms cubic-bezier(.22,1,.36,1) both; transform-origin: center; }
        .migration-liquid-track { transition: left 520ms cubic-bezier(.22,1,.36,1); }
        @media (prefers-reduced-motion: reduce) { .migration-liquid, .migration-liquid-track { animation: none; transition: none; } }
      `}</style>

      <div className={embedded ? "w-full" : "mx-auto max-w-[1440px]"}>
        <div className="overflow-hidden rounded-[24px] border border-color_3 bg-color_2 shadow-sm sm:rounded-[28px]">
          <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-7 sm:py-6">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-color_4 sm:text-2xl">Data Migration</h1>
              <p className="mt-1 text-xs text-color_5 sm:text-sm">Move data between connected databases.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-color_3 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-color_5 sm:inline-flex">Super Admin</span>
              <button type="button" onClick={() => void refresh()} disabled={loading || busy} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-xs font-semibold text-color_5 transition hover:bg-color_3 disabled:opacity-50">
                <RefreshCw size={13} className={loading ? "animate-spin" : ""}/> Refresh
              </button>
            </div>
          </header>

          {error && !result && <div role="alert" className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300 sm:mx-7"><CircleAlert size={17} className="mt-0.5 shrink-0"/>{error}</div>}

          <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,.9fr)]">
            <section className="min-w-0 space-y-6 px-5 py-5 sm:px-7 sm:py-6 lg:px-7 lg:py-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0 rounded-2xl border border-color_3 bg-color_1/60 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_5">From · Source</span>
                    {sourceInfo && <span className={"rounded-full px-2 py-1 text-[10px] font-semibold " + (sourceInfo.connected ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-600")}>{sourceInfo.connected ? "Connected" : "Unavailable"}</span>}
                  </div>
                  <div className="mb-3 flex min-h-7 items-center gap-2">
                    <Database size={18} className="shrink-0 text-color_5"/>
                    <span className="truncate text-sm font-semibold text-color_4">{sourceInfo?.name ?? "Choose a source"}</span>
                  </div>
                  <details className="group relative">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-3 py-2.5 text-xs text-color_4 transition hover:border-color_5 [&::-webkit-details-marker]:hidden">
                      <span>{source ? "Change source database" : "Select source database"}</span>
                      <ChevronDown size={14} className="shrink-0 text-color_5 transition group-open:rotate-180"/>
                    </summary>
                    <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-1.5 shadow-xl">
                      {inventory.map((item) => {
                        const disabled = loading || busy || !item.connected;
                        return (
                          <button key={item.key} type="button" disabled={disabled} onClick={(event) => { chooseSource(item.key); const details = event.currentTarget.closest("details"); details?.removeAttribute("open"); }} className={"flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2.5 text-left text-xs transition " + (source === item.key ? "bg-color_3 font-semibold text-color_4" : "text-color_5 hover:bg-color_1 hover:text-color_4") + (disabled ? " cursor-not-allowed opacity-40" : "")}>
                            <span>{item.name}</span><span className="text-[10px]">{item.connected ? (source === item.key ? "Selected" : "Connected") : "Unavailable"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </details>
                  {sourceInfo && <p className="mt-2.5 text-[10px] text-color_5">{formatCount(sourceInfo.collectionCount)} collections <span className="px-1">·</span> {formatCount(sourceInfo.recordCount)} records</p>}
                </div>

                <div className="min-w-0 rounded-2xl border border-color_3 bg-color_1/60 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_5">To · Destination</span>
                    {mode !== "delete" && targets.length > 0 && <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">{targets.length} selected</span>}
                  </div>
                  <div className="mb-3 flex min-h-7 items-center gap-2">
                    <Database size={18} className="shrink-0 text-color_5"/>
                    <span className="truncate text-sm font-semibold text-color_4">{mode === "delete" ? "Source only" : targets.length ? targets.map((key) => LABELS[key]).join(" + ") : "Choose destination"}</span>
                  </div>
                  {mode === "delete" ? (
                    <div className="rounded-xl border border-dashed border-color_3 px-3 py-2.5 text-xs text-color_5">Delete runs on the source database only.</div>
                  ) : (
                    <details className="group relative">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-3 py-2.5 text-xs text-color_4 transition hover:border-color_5 [&::-webkit-details-marker]:hidden">
                        <span>{targets.length ? "Edit destination selection" : "Select destination database"}</span>
                        <ChevronDown size={14} className="shrink-0 text-color_5 transition group-open:rotate-180"/>
                      </summary>
                      <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-2 shadow-xl">
                        {inventory.map((item) => {
                          const checked = targets.includes(item.key);
                          const disabled = loading || busy || !item.connected || item.key === source || (!checked && targets.length >= 2);
                          return (
                            <label key={item.key} className={"flex items-center gap-2 rounded-lg px-2.5 py-2.5 text-xs " + (disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer hover:bg-color_1")}>
                              <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => toggleTarget(item.key, event.target.checked)} className="h-3.5 w-3.5 accent-current"/>
                              <span className="min-w-0 flex-1 text-color_4">{item.name}</span>
                              <span className="text-[10px] text-color_5">{item.connected ? (checked ? "Selected" : "Connected") : "Unavailable"}</span>
                            </label>
                          );
                        })}
                        <p className="px-2.5 pb-1 pt-2 text-[10px] text-color_5">Choose up to two connected destinations.</p>
                      </div>
                    </details>
                  )}
                  {mode !== "delete" && targets.length > 0 && <p className="mt-2.5 text-[10px] text-color_5">Destination data is checked before the operation runs.</p>}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-end justify-between gap-3">
                  <div><h2 className="text-sm font-semibold text-color_4">Choose action</h2><p className="mt-1 text-xs text-color_5">What should happen to the selected data?</p></div>
                  <span className="hidden text-[10px] text-color_5 sm:inline">Select one</span>
                </div>
                <div className="relative grid grid-cols-4 gap-1 rounded-2xl border border-color_3 bg-color_1 p-1.5" role="group" aria-label="Choose migration action">
                  <div className="migration-liquid-track pointer-events-none absolute bottom-1.5 top-1.5 w-[calc(25%-6px)]" style={{ left: `calc(6px + ${selectedIndex * 25}% - ${selectedIndex * 2}px)` }}><div key={mode} className="migration-liquid h-full w-full rounded-xl shadow-sm" style={{ backgroundColor: selectedAction.color }}/></div>
                  {ACTIONS.map((item) => {
                    const Icon = item.icon;
                    const active = mode === item.id;
                    return (
                      <button key={item.id} type="button" aria-pressed={active} disabled={busy} onClick={() => { setMode(item.id); setDragPercent(0); setResult(null); setError(""); }} className={"relative z-10 flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-3 text-xs font-semibold transition-colors duration-200 disabled:opacity-60 sm:flex-row sm:gap-2 sm:py-3.5 " + (active ? "text-white" : "text-color_5 hover:text-color_4")}>
                        <Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 min-h-8 text-xs leading-5 text-color_5">
                  {mode === "copy" && "Copy source records to each destination. Matching IDs are overwritten; destination-only records stay."}
                  {mode === "move" && "Verify each destination, then remove the transferred records from the source."}
                  {mode === "update" && "Update matching IDs at each destination. Records that do not exist there are skipped."}
                  {mode === "delete" && "Permanently remove the selected data from the source. No destination is needed."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-color_3 pt-4">
                <span className="text-xs font-semibold text-color_4">Data scope</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" disabled={busy} onClick={() => { setScopeType("all"); setResult(null); }} className={"rounded-lg border px-3 py-2 text-[11px] font-semibold transition " + (scopeType === "all" ? "border-color_6 bg-color_6/10 text-color_4" : "border-color_3 text-color_5 hover:bg-color_1")}>Full database</button>
                  <button type="button" disabled={busy} onClick={() => { setScopeType("app"); setResult(null); }} className={"rounded-lg border px-3 py-2 text-[11px] font-semibold transition " + (scopeType === "app" ? "border-color_6 bg-color_6/10 text-color_4" : "border-color_3 text-color_5 hover:bg-color_1")}>One mini-app</button>
                </div>
                {scopeType === "app" && (
                  <select value={appId} onChange={(event) => { setAppId(event.target.value); setResult(null); }} disabled={busy} className="min-w-0 flex-1 rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-xs text-color_4">
                    {Object.entries(MINI_APP_SWITCHES).map(([id, app]) => <option key={id} value={id}>{app.name}</option>)}
                  </select>
                )}
                {mode !== "delete" && targets.length === 1 && (
                  <label className="flex w-full items-start gap-2 pt-1 text-[11px] text-color_5 sm:w-auto sm:flex-1">
                    <input type="checkbox" checked={switchActive} onChange={(event) => setSwitchActive(event.target.checked)} disabled={busy} className="mt-0.5"/>
                    Also make destination the active MainApp database
                  </label>
                )}
              </div>

              <div className="border-t border-color_3 pt-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-color_4">{canRun ? `Ready to ${operationLabel}?` : "Ready to confirm?"}</h2>
                  <span className="rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ color: selectedAction.ink, backgroundColor: selectedAction.soft }}>{selectedAction.label} selected</span>
                </div>
                <div
                  ref={trackRef}
                  role="slider"
                  aria-label={`Slide to ${operationLabel} data`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(dragPercent)}
                  aria-disabled={!canRun}
                  tabIndex={canRun ? 0 : -1}
                  onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId) && canRun) updateDragFromPointer(event.clientX); }}
                  onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); finishDrag(); }}
                  onPointerCancel={() => setDragPercent(0)}
                  onKeyDown={(event) => {
                    if (!canRun) return;
                    if (trackRef.current) setTrackWidth(trackRef.current.getBoundingClientRect().width);
                    if (event.key === "ArrowRight" || event.key === "ArrowUp") { event.preventDefault(); setDragPercent((value) => Math.min(100, value + 10)); }
                    if (event.key === "ArrowLeft" || event.key === "ArrowDown") { event.preventDefault(); setDragPercent((value) => Math.max(0, value - 10)); }
                    if (event.key === "Home") setDragPercent(0);
                    if (event.key === "End") setDragPercent(100);
                    if ((event.key === "Enter" || event.key === " ") && dragPercent >= 92) { event.preventDefault(); void activateTransfer(); }
                  }}
                  className={"relative h-14 select-none overflow-hidden rounded-full p-1 outline-none ring-offset-2 focus-visible:ring-2 " + (canRun ? "cursor-grab active:cursor-grabbing" : "cursor-not-allowed opacity-50")}
                  style={{ backgroundColor: selectedAction.soft, touchAction: "pan-y" }}
                >
                  <div className="absolute inset-y-1 left-1 rounded-full transition-[width] duration-75" style={{ width: `${dragPercent > 0 ? 48 + Math.max(0, trackWidth - 56) * dragPercent / 100 : 0}px`, backgroundColor: selectedAction.color, opacity: dragPercent > 0 ? 1 : 0 }}/>
                  <div className="absolute inset-0 flex items-center justify-center px-14 text-xs font-semibold transition-opacity" style={{ color: selectedAction.ink, opacity: Math.max(.15, 1 - dragPercent / 65) }}>
                    {busy ? "Working…" : `Slide to ${operationLabel}`}
                  </div>
                  <div onPointerDown={(event) => { if (!canRun) return; event.stopPropagation(); trackRef.current?.setPointerCapture(event.pointerId); updateDragFromPointer(event.clientX); }} className="absolute bottom-1 left-1 top-1 flex w-12 cursor-grab touch-none items-center justify-center rounded-full text-white shadow-md transition-transform duration-75 active:cursor-grabbing" style={{ backgroundColor: selectedAction.color, transform: `translateX(${Math.max(0, trackWidth - 56) * dragPercent / 100}px)` }}>
                    <ArrowRight size={20}/>
                  </div>
                </div>
                <p className="mt-2 text-center text-[10px] text-color_5">{canRun ? "Drag the handle across to start. Release early and it returns to the start." : loading ? "Checking database connections…" : mode === "delete" ? "Choose a connected source database." : "Choose a connected source and at least one destination."}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-color_5">
                  <span>{mode === "delete" ? "Source only" : targets.length + " destination" + (targets.length === 1 ? "" : "s")}</span>
                  <span>Secure database operation</span>
                </div>
              </div>
            </section>

            <div className="min-w-0 border-t border-color_3 bg-color_1/40 lg:border-l-0 lg:border-t-0">
              <div className="border-b border-color_3 px-5 py-3 sm:px-7 lg:hidden">
                <button type="button" onClick={() => setShowMobileMonitor((value) => !value)} className="flex w-full items-center justify-between text-sm font-semibold text-color_4">
                  <span className="flex items-center gap-2"><span className={"h-2 w-2 rounded-full " + (busy ? "animate-pulse bg-blue-500" : result?.ok ? "bg-emerald-500" : result || error ? "bg-red-500" : "bg-color_5")}/> Migration monitor</span>
                  <ChevronDown size={16} className={showMobileMonitor ? "rotate-180 transition" : "transition"}/>
                </button>
              </div>
              <div className={showMobileMonitor || busy || result || error ? "block" : "hidden lg:block"}>{monitor}</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
