"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  CircleAlert,
  Copy,
  Database,
  Layers,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import {
  getDatabaseMigrationInventory,
  type DatabaseInventoryItem,
  type DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";
import MigrationMonitor from "./MigrationMonitor";
import {
  runManagedDatabaseOperation,
  type ManagedDatabaseOperationResult,
  type ManagedMigrationMode,
} from "./database-migration.actions";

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

type Props = {
  embedded?: boolean;
  onMonitorChange?: (monitor: ReactNode | null) => void;
};

export default function MigrationStudio({ embedded = false, onMonitorChange }: Props) {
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
  const [sourcePickerOpen, setSourcePickerOpen] = useState(false);
  const [destinationPickerOpen, setDestinationPickerOpen] = useState(false);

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

  const operationLabel = mode === "delete" ? "delete" : mode;
  const resultScope = result?.scope;
  const scopeLabel = resultScope?.type === "all"
    ? "Full database"
    : resultScope?.type === "app"
      ? (MINI_APP_SWITCHES[resultScope.appId]?.name ?? resultScope.appId)
      : scopeType === "all" ? "Full database" : (MINI_APP_SWITCHES[appId]?.name ?? appId);

  const dismissResult = useCallback(() => {
    setResult(null);
    setError("");
  }, []);

  const monitor = useMemo(
    () => (
      <MigrationMonitor
        busy={busy}
        error={error}
        result={result}
        mode={mode}
        source={source}
        targets={targets}
        scopeLabel={scopeLabel}
        onDismiss={dismissResult}
      />
    ),
    [busy, error, result, mode, source, targets, scopeLabel, dismissResult]
  );

  useEffect(() => {
    onMonitorChange?.(monitor);
  }, [monitor, onMonitorChange]);

  useEffect(() => () => {
    onMonitorChange?.(null);
  }, [onMonitorChange]);

  return (
    <div className={embedded ? "w-full min-w-0 text-color_4" : "min-h-screen bg-color_1 px-3 py-5 text-color_4 sm:px-6 sm:py-8"}>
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
          <div className="flex justify-end px-5 pt-4 sm:px-7">
            <button type="button" onClick={() => void refresh()} disabled={loading || busy} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-xs font-semibold text-color_5 transition hover:bg-color_3 disabled:opacity-50">
              <RefreshCw size={13} className={loading ? "animate-spin" : ""}/> Refresh connections
            </button>
          </div>

          {error && !result && <div role="alert" className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300 sm:mx-7"><CircleAlert size={17} className="mt-0.5 shrink-0"/>{error}</div>}

          <div className="grid min-w-0 grid-cols-1">
            <section className="min-w-0 space-y-6 px-5 py-5 sm:px-7 sm:py-6 lg:px-7 lg:py-7">
              <div className="grid min-w-0 gap-4 md:grid-cols-2">
                <div className="relative min-w-0 rounded-2xl border border-color_3 bg-color_1/50 p-4 sm:p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-[0.2em] text-color_5">FROM</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-color_2 px-2.5 py-1 text-[10px] font-semibold text-color_5"><ArrowRight size={11}/> Source</span>
                  </div>
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 bg-color_2 text-color_5 shadow-sm"><Database size={20}/></div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-color_5">Source database</p>
                      <p className="mt-1 truncate text-lg font-bold tracking-tight text-color_4">{sourceInfo?.name ?? "Choose a database"}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-color_5">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <span className={"h-1.5 w-1.5 rounded-full " + (sourceInfo?.connected ? "bg-emerald-500" : "bg-color_5")}/>
                          {sourceInfo?.connected ? "Connected" : sourceInfo ? "Unavailable" : "Not selected"}
                        </span>
                        {sourceInfo && <span>{formatCount(sourceInfo.collectionCount)} collections</span>}
                        {sourceInfo && <span>{formatCount(sourceInfo.recordCount)} records</span>}
                      </div>
                    </div>
                  </div>
                  <div className="relative mt-5 border-t border-color_3 pt-4">
                    <button type="button" aria-expanded={sourcePickerOpen} onClick={() => { setSourcePickerOpen((open) => !open); setDestinationPickerOpen(false); }} disabled={loading || busy} className="flex w-full items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-3.5 py-3 text-left text-xs font-semibold text-color_4 shadow-sm transition hover:border-color_5 disabled:opacity-60">
                      <span className="inline-flex min-w-0 items-center gap-2"><Database size={15} className="shrink-0 text-color_5"/><span className="truncate">{sourceInfo ? "Change source database" : "Select source database"}</span></span>
                      <ArrowRight size={14} className="shrink-0 rotate-90 text-color_5"/>
                    </button>
                    {sourcePickerOpen && <div role="listbox" aria-label="Choose source database" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-60 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-2 shadow-xl">
                      {inventory.map((item) => {
                        const disabled = loading || busy || !item.connected;
                        return <button key={item.key} type="button" role="option" aria-selected={source === item.key} disabled={disabled} onClick={() => { chooseSource(item.key); setSourcePickerOpen(false); }} className={"flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-xs transition " + (source === item.key ? "bg-color_3 font-semibold text-color_4" : "text-color_5 hover:bg-color_1 hover:text-color_4") + (disabled ? " cursor-not-allowed opacity-40" : "")}>
                          <span className="flex min-w-0 items-center gap-2.5"><Database size={15} className="shrink-0"/><span className="truncate">{item.name}</span></span>
                          <span className="shrink-0 text-[10px]">{item.connected ? (source === item.key ? "Selected" : "Connected") : "Unavailable"}</span>
                        </button>;
                      })}
                    </div>}
                  </div>
                </div>

                <div className="relative min-w-0 rounded-2xl border border-color_3 bg-color_1/50 p-4 sm:p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-[0.2em] text-color_5">TO</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-color_2 px-2.5 py-1 text-[10px] font-semibold text-color_5"><ArrowRight size={11}/> Destination</span>
                  </div>
                  {mode === "delete" ? <div className="flex min-h-[112px] items-center gap-3 rounded-xl border border-dashed border-color_3 bg-color_2/60 p-4 text-xs text-color_5"><Trash2 size={18} className="shrink-0"/>Delete runs on the source database only. No destination is needed.</div> : <>
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 bg-color_2 text-color_5 shadow-sm"><Database size={20}/></div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-color_5">Destination</p>
                        {targets.length ? targets.map((key) => {
                          const info = inventory.find((item) => item.key === key);
                          return <div key={key} className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                            <p className="truncate text-lg font-bold tracking-tight text-color_4">{info?.name ?? LABELS[key]}</p>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-color_5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/>Connected</span>
                            {info && <span className="text-[11px] text-color_5">{formatCount(info.collectionCount)} collections</span>}
                          </div>;
                        }) : <p className="mt-1 text-lg font-bold tracking-tight text-color_4">Choose a database</p>}
                        {targets.length > 1 && <p className="mt-1 text-[10px] text-color_5">Up to two destinations selected</p>}
                      </div>
                    </div>
                    <div className="relative mt-5 border-t border-color_3 pt-4">
                      <button type="button" aria-expanded={destinationPickerOpen} onClick={() => { setDestinationPickerOpen((open) => !open); setSourcePickerOpen(false); }} disabled={loading || busy} className="flex w-full items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-3.5 py-3 text-left text-xs font-semibold text-color_4 shadow-sm transition hover:border-color_5 disabled:opacity-60">
                        <span className="inline-flex min-w-0 items-center gap-2"><Database size={15} className="shrink-0 text-color_5"/><span className="truncate">{targets.length ? "Manage destination databases" : "Select destination database"}</span></span>
                        <ArrowRight size={14} className="shrink-0 rotate-90 text-color_5"/>
                      </button>
                      {destinationPickerOpen && <div role="listbox" aria-label="Choose destination databases" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-2 shadow-xl">
                        {inventory.map((item) => {
                          const checked = targets.includes(item.key);
                          const disabled = loading || busy || !item.connected || item.key === source || (!checked && targets.length >= 2);
                          return <button key={item.key} type="button" role="option" aria-selected={checked} disabled={disabled} onClick={() => { toggleTarget(item.key, !checked); }} className={"flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-xs transition " + (checked ? "bg-color_3 font-semibold text-color_4" : "text-color_5 hover:bg-color_1 hover:text-color_4") + (disabled ? " cursor-not-allowed opacity-40" : "")}>
                            <span className="flex min-w-0 items-center gap-2.5"><Database size={15} className="shrink-0"/><span className="truncate">{item.name}</span></span>
                            <span className="shrink-0 text-[10px]">{!item.connected ? "Unavailable" : item.key === source ? "Source database" : checked ? "Selected" : "Connected"}</span>
                          </button>;
                        })}
                        <p className="px-3 pb-1 pt-2 text-[10px] text-color_5">Select up to two connected databases. Select again to remove one.</p>
                      </div>}
                    </div>
                  </>}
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
                      <button key={item.id} type="button" aria-pressed={active} disabled={busy} onClick={() => { setMode(item.id); setDragPercent(0); setResult(null); setError(""); setSourcePickerOpen(false); setDestinationPickerOpen(false); }} className={"relative z-10 flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-3 text-xs font-semibold transition-colors duration-200 disabled:opacity-60 sm:flex-row sm:gap-2 sm:py-3.5 " + (active ? "text-white" : "text-color_5 hover:text-color_4")}>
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

              <div className="rounded-2xl border border-color_3 bg-color_1/40 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2"><Layers size={16} className="text-color_5"/><h2 className="text-sm font-bold text-color_4">What do you want to migrate?</h2></div>
                    <p className="mt-1 text-xs leading-5 text-color_5">Choose the full database or limit the transfer to one mini-app.</p>
                  </div>
                  <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:min-w-[260px]">
                    <button type="button" disabled={busy} onClick={() => { setScopeType("all"); setResult(null); }} className={"rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition " + (scopeType === "all" ? "border-color_6 bg-color_6/10 text-color_4 shadow-sm" : "border-color_3 bg-color_2 text-color_5 hover:bg-color_1")}>
                      <span className="block">Full database</span><span className="mt-1 block text-[10px] font-normal opacity-75">All collections</span>
                    </button>
                    <button type="button" disabled={busy} onClick={() => { setScopeType("app"); setResult(null); }} className={"rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition " + (scopeType === "app" ? "border-color_6 bg-color_6/10 text-color_4 shadow-sm" : "border-color_3 bg-color_2 text-color_5 hover:bg-color_1")}>
                      <span className="block">One mini-app</span><span className="mt-1 block text-[10px] font-normal opacity-75">Selected app only</span>
                    </button>
                  </div>
                </div>
                {scopeType === "app" && <div className="mt-4 border-t border-color_3 pt-4">
                  <label htmlFor="migration-mini-app" className="mb-2 block text-[11px] font-semibold text-color_5">SELECT MINI-APP</label>
                  <div className="relative">
                    <select id="migration-mini-app" value={appId} onChange={(event) => { setAppId(event.target.value); setResult(null); }} disabled={busy} className="w-full appearance-none rounded-xl border border-color_3 bg-color_2 px-4 py-3 pr-10 text-sm font-semibold text-color_4 shadow-sm outline-none transition focus:border-color_6 focus:ring-2 focus:ring-color_6/15 disabled:opacity-60">
                      {Object.entries(MINI_APP_SWITCHES).map(([id, app]) => <option key={id} value={id}>{app.name}</option>)}
                    </select>
                    <ArrowRight size={15} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-color_5"/>
                  </div>
                  <p className="mt-2 text-[10px] text-color_5">Only the collections linked to this mini-app are included.</p>
                </div>}
                {mode !== "delete" && targets.length === 1 && <label className="mt-4 flex w-full items-start gap-2 border-t border-color_3 pt-4 text-[11px] leading-5 text-color_5">
                  <input type="checkbox" checked={switchActive} onChange={(event) => setSwitchActive(event.target.checked)} disabled={busy} className="mt-0.5"/>
                  Also make the destination the active MainApp database
                </label>}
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

          </div>
          <div className="border-t border-color_3 bg-color_1/40 xl:hidden">{monitor}</div>
        </div>
      </div>
    </div>
  );
}
