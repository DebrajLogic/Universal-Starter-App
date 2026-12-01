"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronDown,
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
import type {
  ManagedDatabaseOperationResult,
  ManagedMigrationMode,
  MigrationProgress,
} from "../actions/database-migration.actions";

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

// Read the same saved byte totals shown in Database Usage; this never scans a provider.
type SavedDatabaseSize = {
  estimatedBytes: number | null;
  status?: string;
};

type SavedDatabaseUsageResponse = {
  ok?: boolean;
  usage?: Record<string, SavedDatabaseSize>;
};

// Keep the size label exact while choosing a unit people can scan quickly.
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

// Add a live tank without changing the existing database selectors.
function DatabaseSizeCylinder({
  bytes,
  fillLevel,
  accent,
  status,
}: {
  bytes: number | null | undefined;
  fillLevel: number;
  accent: "blue" | "green";
  status?: string;
}) {
  const liquidColor = accent === "blue" ? "#3B82F6" : "#10B981";
  const ready = bytes !== null && bytes !== undefined;

  return (
    <div
      className="flex w-[58px] shrink-0 flex-col items-center gap-1"
      data-inspector-name="SA-MIGRATION-DATABASE-SIZE-CYLINDER"
    >
      <div
        className="relative h-[58px] w-[34px] overflow-hidden rounded-[18px] border border-color_3 bg-color_2/80 shadow-inner"
        role="img"
        aria-label={"Database size " + formatDatabaseBytes(bytes)}
      >
        <div
          className="absolute inset-x-0 bottom-0 rounded-b-[16px]"
          style={{
            height: (ready ? fillLevel : 0) + "%",
            backgroundColor: liquidColor,
            opacity: ready ? 0.82 : 0,
            transition: "height 900ms cubic-bezier(.22,1,.36,1), opacity 300ms ease",
          }}
        >
          <div
            className="absolute -top-1 left-[-3px] h-2 w-10 rounded-[50%] border border-white/30"
            style={{ backgroundColor: liquidColor }}
          />
        </div>
        <div className="pointer-events-none absolute inset-x-1 top-1 h-1 rounded-full bg-white/35" />
      </div>
      <span className="max-w-full text-center text-[10px] font-bold tabular-nums text-color_4">
        {formatDatabaseBytes(bytes)}
      </span>
      {status === "needs-recalculation" && (
        <span className="text-[8px] leading-none text-amber-600 dark:text-amber-400">
          Estimate may be stale
        </span>
      )}
    </div>
  );
}

const LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite",
  mongodb: "MongoDB",
};

function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

type ConnectionState = "unknown" | "checking" | "connected" | "not-configured" | "offline" | "failed";

type DatabaseHealthResponse = {
  ok?: boolean;
  stage?: string;
  error?: string;
  details?: { message?: string; code?: string | number | null };
};

function connectionStatusLabel(state: ConnectionState) {
  switch (state) {
    case "checking": return "Connecting…";
    case "connected": return "Connected";
    case "not-configured": return "Not configured";
    case "offline": return "Offline";
    case "failed": return "Connection failed";
    default: return "Not checked";
  }
}

function ConnectionStatusPill({ state }: { state: ConnectionState | "not-selected" }) {
  const tone = state === "connected"
    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
    : state === "checking"
      ? "bg-blue-500/10 text-blue-700 dark:text-blue-400"
      : state === "offline" || state === "failed"
        ? "bg-red-500/10 text-red-700 dark:text-red-400"
        : "bg-color_2 text-color_5";

  return (
    <span className={"inline-flex min-h-[22px] shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold " + tone}>
      {state === "checking" ? <RefreshCw size={10} className="animate-spin"/> :
        state === "connected" ? <Check size={10}/> :
          state === "not-selected" || state === "unknown" ? <span className="h-1.5 w-1.5 rounded-full bg-current"/> :
            <CircleAlert size={10}/>}
      {state === "not-selected" ? "Not selected" : connectionStatusLabel(state)}
    </span>
  );
}

function aggregateConnectionState(keys: DatabaseKey[], states: Record<DatabaseKey, ConnectionState>): ConnectionState | "not-selected" {
  if (!keys.length) return "not-selected";
  const selectedStates = keys.map((key) => states[key] ?? "unknown");
  if (selectedStates.includes("checking")) return "checking";
  if (selectedStates.includes("not-configured")) return "not-configured";
  if (selectedStates.includes("offline")) return "offline";
  if (selectedStates.includes("failed")) return "failed";
  return selectedStates.every((state) => state === "connected") ? "connected" : "unknown";
}

type MigrationConfirmSliderProps = {
  canRun: boolean;
  canInteract: boolean;
  scopeSelected: boolean;
  operationLabel: string;
  selectedAction: (typeof ACTIONS)[number];
  dragPercent: number;
  setDragPercent: (value: number | ((current: number) => number)) => void;
  busy: boolean;
  loading: boolean;
  mode: ManagedMigrationMode;
  targetsLength: number;
  onFinishDrag: () => void;
};

function MigrationConfirmSlider({
  canRun,
  canInteract,
  scopeSelected,
  operationLabel,
  selectedAction,
  dragPercent,
  setDragPercent,
  busy,
  loading,
  mode,
  targetsLength,
  onFinishDrag,
}: MigrationConfirmSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  function updateDragFromPointer(clientX: number) {
    const bounds = trackRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setTrackWidth(bounds.width);
    const handleWidth = 48;
    const usableWidth = Math.max(1, bounds.width - handleWidth - 8);
    const next = Math.min(100, Math.max(0, ((clientX - bounds.left - handleWidth / 2 - 4) / usableWidth) * 100));
    setDragPercent(next);
  }

  return (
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
        tabIndex={canInteract ? 0 : -1}
        onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId) && canInteract) updateDragFromPointer(event.clientX); }}
        onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); if (canInteract) onFinishDrag(); }}
        onPointerCancel={() => setDragPercent(0)}
        onKeyDown={(event) => {
          if (!canInteract) return;
          if (trackRef.current) setTrackWidth(trackRef.current.getBoundingClientRect().width);
          if (event.key === "ArrowRight" || event.key === "ArrowUp") { event.preventDefault(); setDragPercent((value) => Math.min(100, value + 10)); }
          if (event.key === "ArrowLeft" || event.key === "ArrowDown") { event.preventDefault(); setDragPercent((value) => Math.max(0, value - 10)); }
          if (event.key === "Home") setDragPercent(0);
          if (event.key === "End") setDragPercent(100);
          if ((event.key === "Enter" || event.key === " ") && dragPercent >= 92) { event.preventDefault(); onFinishDrag(); }
        }}
        className={"relative h-14 select-none overflow-hidden rounded-full p-1 outline-none ring-offset-2 focus-visible:ring-2 " + (!canRun ? "cursor-not-allowed opacity-40 grayscale" : "cursor-grab active:cursor-grabbing")}
        style={{ backgroundColor: selectedAction.soft, touchAction: "pan-y" }}
      >
        <div className="absolute inset-y-1 left-1 rounded-full transition-[width] duration-75" style={{ width: `${dragPercent > 0 ? 48 + Math.max(0, trackWidth - 56) * dragPercent / 100 : 0}px`, backgroundColor: selectedAction.color, opacity: dragPercent > 0 ? 1 : 0 }}/>
        <div className="absolute inset-0 flex items-center justify-center px-14 text-xs font-semibold transition-opacity" style={{ color: selectedAction.ink, opacity: Math.max(.15, 1 - dragPercent / 65) }}>
          {busy ? "Working…" : `Slide to ${operationLabel}`}
        </div>
        <div onPointerDown={(event) => { if (!canInteract) return; event.stopPropagation(); trackRef.current?.setPointerCapture(event.pointerId); updateDragFromPointer(event.clientX); }} className="absolute bottom-1 left-1 top-1 flex w-12 cursor-grab touch-none items-center justify-center rounded-full text-white shadow-md transition-transform duration-75 active:cursor-grabbing" style={{ backgroundColor: selectedAction.color, transform: `translateX(${Math.max(0, trackWidth - 56) * dragPercent / 100}px)` }}>
          <ArrowRight size={20}/>
        </div>
      </div>
      <p className="mt-2 text-center text-[10px] text-color_5">{busy ? "Working…" : loading ? "Checking database connections…" : canRun ? "Drag the handle across to start. Release early and it returns to the start." : !scopeSelected ? "Choose what to migrate to unlock the slider." : mode === "delete" ? "Load a connected source database to unlock the slider." : "Load both source and destination databases to unlock the slider."}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-color_5">
        <span>{mode === "delete" ? "Source only" : targetsLength + " destination" + (targetsLength === 1 ? "" : "s")}</span>
        <span>Secure database operation</span>
      </div>
    </div>
  );
}

type Props = {
  embedded?: boolean;
  onMonitorChange?: (monitor: ReactNode | null) => void;
};

export default function MigrationStudio({ embedded = false, onMonitorChange }: Props) {
  const router = useRouter();
  const sourceCardRef = useRef<HTMLDivElement>(null);
  const destinationCardRef = useRef<HTMLDivElement>(null);
  const scopePickerRef = useRef<HTMLDivElement>(null);
  const [inventory, setInventory] = useState<DatabaseInventoryItem[]>([]);
  const [connectionStates, setConnectionStates] = useState<Record<DatabaseKey, ConnectionState>>({
    "local-json": "unknown",
    appwrite: "unknown",
    mongodb: "unknown",
  });
  const [source, setSource] = useState<DatabaseKey | "">("");
  const [targets, setTargets] = useState<DatabaseKey[]>([]);
  const [mode, setMode] = useState<ManagedMigrationMode>("copy");
  const [scopeType, setScopeType] = useState<"" | "all" | "app">("");
  const [appId, setAppId] = useState("");
  const [switchActive, setSwitchActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ManagedDatabaseOperationResult | null>(null);
  const [progress, setProgress] = useState<MigrationProgress | null>(null);
  const [progressSteps, setProgressSteps] = useState<MigrationProgress[]>([]);
  const [dragPercent, setDragPercent] = useState(0);
  const [sourcePickerOpen, setSourcePickerOpen] = useState(false);
  const [destinationPickerOpen, setDestinationPickerOpen] = useState(false);
  const [appPickerOpen, setAppPickerOpen] = useState(false);
  const [scopePickerOpen, setScopePickerOpen] = useState(false);
  const [missingSelection, setMissingSelection] = useState<"source" | "destination" | "scope" | null>(null);
  const [databaseSizes, setDatabaseSizes] = useState<Record<string, SavedDatabaseSize>>({});

  const checkConnection = useCallback(async (item: DatabaseInventoryItem) => {
    if (!item.configured) {
      setConnectionStates((current) => ({ ...current, [item.key]: "not-configured" }));
      return;
    }

    setConnectionStates((current) => ({ ...current, [item.key]: "checking" }));
    try {
      const response = await fetch("/api/control-center/database-health?provider=" + encodeURIComponent(item.key), { cache: "no-store" });
      const data = await response.json() as DatabaseHealthResponse;
      let nextState: ConnectionState;

      if (response.ok && data.ok) {
        nextState = "connected";
      } else if (data.stage === "configuration") {
        nextState = "not-configured";
      } else {
        const message = [data.error, data.details?.message].filter(Boolean).join(" ").toLowerCase();
        nextState = /(econnrefused|econnreset|etimedout|enotfound|eai_again|network|fetch failed|socket|timed out|timeout|dns|unreachable|connection refused)/.test(message)
          ? "offline"
          : "failed";
      }

      setConnectionStates((current) => ({ ...current, [item.key]: nextState }));
    } catch {
      setConnectionStates((current) => ({ ...current, [item.key]: "failed" }));
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const nextInventory = await getDatabaseMigrationInventory();
      setInventory(nextInventory);
      setConnectionStates((current) => {
        const next = { ...current };
        nextInventory.forEach((item) => { next[item.key] = item.configured ? "checking" : "not-configured"; });
        return next;
      });
      setLoading(false);
      await Promise.all(nextInventory.map((item) => checkConnection(item)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not check database adapters.");
    } finally {
      setLoading(false);
    }
  }, [checkConnection]);

  useEffect(() => { void refresh(); }, [refresh]);

  // Reuse saved estimates so the tanks follow successful writes without
  // adding provider reads or full database scans to the migration screen.
  const refreshDatabaseSizes = useCallback(async () => {
    try {
      const response = await fetch("/api/control-center/database-usage", {
        cache: "no-store",
      });
      if (!response.ok) return;

      const snapshot = await response.json() as SavedDatabaseUsageResponse;
      if (snapshot.ok && snapshot.usage) {
        setDatabaseSizes(snapshot.usage);
      }
    } catch {
      // Keep the last known size visible if a background refresh fails.
    }
  }, []);

  useEffect(() => {
    void refreshDatabaseSizes();
    const interval = window.setInterval(() => {
      void refreshDatabaseSizes();
    }, 10000);

    return () => window.clearInterval(interval);
  }, [refreshDatabaseSizes]);

  const sourceSize = source ? databaseSizes[source] : undefined;
  const destinationSize = targets.length
    ? targets.reduce<number | null>((total, key) => {
        const bytes = databaseSizes[key]?.estimatedBytes;
        if (bytes === null || bytes === undefined || total === null) {
          return null;
        }
        return total + bytes;
      }, 0)
    : null;
  const destinationSizeStatus = targets.some(
    (key) => databaseSizes[key]?.status === "needs-recalculation"
  )
    ? "needs-recalculation"
    : "ready";
  const largestSavedSize = Math.max(
    0,
    ...Object.values(databaseSizes).map((item) => item.estimatedBytes ?? 0)
  );
  const getTankFillLevel = (bytes: number | null | undefined) => {
    if (bytes === null || bytes === undefined || bytes <= 0 || largestSavedSize <= 0) {
      return 0;
    }

    // This is only a relative visual scale; the exact byte size stays below.
    return Math.max(12, Math.min(88, 12 + (bytes / largestSavedSize) * 76));
  };

  const sourceInfo = inventory.find((item) => item.key === source);
  const targetInfos = targets.map((key) => inventory.find((item) => item.key === key)).filter(Boolean) as DatabaseInventoryItem[];
  const sourceConnected = Boolean(source && connectionStates[source] === "connected");
  const targetInfosConnected = targets.length > 0 && targets.every((key) => connectionStates[key] === "connected");
  const destinationStatus = aggregateConnectionState(targets, connectionStates);
  const selectedAction = ACTIONS.find((item) => item.id === mode) ?? ACTIONS[0];
  const selectedIndex = ACTIONS.findIndex((item) => item.id === mode);
  const canRun = Boolean(
    source && sourceConnected &&
    (mode === "delete" || (
      targets.length > 0 &&
      targetInfos.length === targets.length &&
      targetInfosConnected
    )) &&
    (scopeType === "all" || (scopeType === "app" && Boolean(appId))) && !busy && !loading
  );

  function chooseSource(value: string) {
    const nextSource = value as DatabaseKey | "";
    setSource(nextSource);
    if (nextSource) setTargets((current) => current.filter((key) => key !== nextSource));
    setDragPercent(0);
    setResult(null);
    setError("");
    const selectedItem = inventory.find((item) => item.key === nextSource);
    if (selectedItem && connectionStates[nextSource] !== "checking") void checkConnection(selectedItem);
  }

  function toggleTarget(key: DatabaseKey, checked: boolean) {
    setTargets((current) => {
      if (!checked) return current.filter((item) => item !== key);
      if (key === source || current.includes(key) || current.length >= 2) return current;
      return [...current, key];
    });
    setDragPercent(0);
    setResult(null);
    setError("");
    if (checked) {
      const selectedItem = inventory.find((item) => item.key === key);
      if (selectedItem && connectionStates[key] !== "checking") void checkConnection(selectedItem);
    }
  }

  const activateTransfer = useCallback(async () => {
    if (!canRun || !source) return;
    setError("");
    setResult(null);
    setBusy(true);
    setDragPercent(0);
    try {
      setProgress(null);
      setProgressSteps([]);
      const response = await fetch("/api/control-center/database-migration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          sourceKey: source,
          targetKeys: mode === "delete" ? [] : targets,
          mode,
          scope: scopeType === "all"
            ? { type: "all" }
            : { type: "app", appId },
          switchActive: switchActive && mode !== "delete" &&
            targets.length === 1,
        }),
      });

      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error || "Could not start the migration.");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("The migration progress stream is unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let operationResult: ManagedDatabaseOperationResult | null = null;

      // Read each progress event as the server sends it.
      const handleEvent = (line: string) => {
        if (!line.trim()) return;
        const event = JSON.parse(line) as {
          type: string;
          progress?: MigrationProgress;
          result?: ManagedDatabaseOperationResult;
          error?: string;
        };

        if (event.type === "progress" && event.progress) {
          setProgress(event.progress);
          setProgressSteps((current) => {
            const last = current[current.length - 1];

            if (last?.step === event.progress!.step) {
              return [...current.slice(0, -1), event.progress!];
            }

            return [...current, event.progress!];
          });
        }

        if (event.type === "result" && event.result) {
          operationResult = event.result;
        }

        if (event.type === "error") {
          throw new Error(event.error || "Database operation failed.");
        }
      };

      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        lines.forEach(handleEvent);
      }

      buffer += decoder.decode();
      if (buffer.trim()) handleEvent(buffer);

      if (!operationResult) {
        throw new Error("The migration ended before returning a result.");
      }

      const completed = operationResult as ManagedDatabaseOperationResult;
      setResult(completed);

      if (!completed.ok) {
        setError(completed.error ||
          "The operation stopped. Review the collection results.");
      }

      if (completed.ok) {
        await Promise.all([refresh(), refreshDatabaseSizes()]);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Database operation failed.");
    } finally {
      setBusy(false);
    }
  }, [canRun, source, mode, targets, scopeType, appId, switchActive, refresh, refreshDatabaseSizes, router]);

  const validateSelections = useCallback(() => {
    const missing = !source || !sourceConnected
      ? "source"
      : mode !== "delete" && (
          targets.length === 0 ||
          targetInfos.length !== targets.length ||
          !targetInfosConnected
        )
        ? "destination"
        : scopeType === "" || (scopeType === "app" && !appId)
          ? "scope"
          : null;

    if (!missing) return false;

    setMissingSelection(missing);
    window.setTimeout(() => setMissingSelection((current) => current === missing ? null : current), 1800);
    const target = missing === "source" ? sourceCardRef.current : missing === "destination" ? destinationCardRef.current : scopePickerRef.current;
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    target?.focus({ preventScroll: true });
    return true;
  }, [source, sourceConnected, mode, targets, targetInfos.length, targetInfosConnected, scopeType, appId]);

  const finishDrag = useCallback(() => {
    if (dragPercent >= 92) {
      if (!canRun) {
        if (!loading && !busy) validateSelections();
        setDragPercent(0);
        return;
      }
      setDragPercent(100);
      void activateTransfer();
    } else {
      setDragPercent(0);
    }
  }, [dragPercent, canRun, loading, busy, validateSelections, activateTransfer]);

  const operationLabel = mode === "delete" ? "delete" : mode;
  const resultScope = result?.scope;
  const scopeLabel = resultScope?.type === "all"
    ? "Full database"
    : resultScope?.type === "app"
      ? (MINI_APP_SWITCHES[resultScope.appId]?.name ?? resultScope.appId)
      : scopeType === "all" ? "Full database" : scopeType === "app" && appId ? (MINI_APP_SWITCHES[appId]?.name ?? appId) : "Not selected";

  // Reset the monitor without changing the selected databases or migration scope.
  const resetMigrationMonitor = useCallback(() => {
    setResult(null);
    setError("");
    setProgress(null);
    setProgressSteps([]);
    setDragPercent(0);
  }, []);

  const canInteract = !busy && !loading;

  // ===========================================================================
  // SCOPE PICKER (Keeps the dropdown stable between dashboard updates)
  // ===========================================================================
  const scopeControl = useMemo(
    () => (
      <div
        ref={scopePickerRef}
        tabIndex={-1}
        className={
          "mb-4 mt-3 rounded-xl border p-3 outline-none " +
          "transition-colors " +
          (missingSelection === "scope"
            ? "migration-missing border-red-500/40"
            : "border-color_3 bg-color_2/60")
        }
      >
        <label
          className={
            "mb-2 block text-[10px] font-semibold uppercase " +
            "tracking-[0.14em] text-color_5"
          }
        >
          Choose what to migrate
        </label>

        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={scopePickerOpen}
            disabled={busy}
            onClick={() => setScopePickerOpen((open) => !open)}
            className={
              "flex w-full items-center justify-between gap-3 " +
              "rounded-xl border border-color_3 bg-color_1 px-3.5 " +
              "py-3 text-left text-xs font-semibold text-color_4 " +
              "shadow-sm transition hover:border-color_5 " +
              "focus:outline-none focus:ring-2 focus:ring-color_6/20 " +
              "disabled:opacity-60"
            }
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Layers
                size={15}
                className="shrink-0 text-color_5"
              />
              <span className="truncate">
                {scopeType === "all"
                  ? "Full database"
                  : scopeType === "app" && appId
                    ? (MINI_APP_SWITCHES[appId]?.name ?? appId)
                    : "Select database or mini-app…"}
              </span>
            </span>

            <ChevronDown
              size={15}
              className={
                "shrink-0 text-color_5 transition-transform " +
                (scopePickerOpen ? "rotate-180" : "")
              }
            />
          </button>

          {/* Show the choices only while the dropdown is open. */}
          {scopePickerOpen && (
            <div
              role="listbox"
              aria-label="Choose migration scope"
              className={
                "absolute left-0 right-0 top-full z-50 mt-2 " +
                "max-h-48 overflow-y-auto overscroll-contain " +
                "touch-pan-y rounded-xl border " +
                "border-color_3 bg-color_2 p-2 shadow-xl"
              }
            >
              <button
                type="button"
                role="option"
                aria-selected={scopeType === "all"}
                onClick={() => {
                  setScopeType("all");
                  setAppId("");
                  setScopePickerOpen(false);
                  setDragPercent(0);
                  setResult(null);
                  setError("");
                }}
                className={
                  "flex w-full items-center justify-between gap-3 " +
                  "rounded-lg px-3 py-3 text-left text-xs transition " +
                  (scopeType === "all"
                    ? "bg-color_3 font-semibold text-color_4"
                    : "text-color_5 hover:bg-color_1 hover:text-color_4")
                }
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Database size={15} className="shrink-0" />
                  <span>Full database</span>
                </span>

                <span
                  className={
                    "shrink-0 rounded-full bg-color_3 px-2.5 py-1 " +
                    "text-[10px] font-semibold text-color_5"
                  }
                >
                  All collections
                </span>
              </button>

              {Object.entries(MINI_APP_SWITCHES).map(([id, app]) => {
                const selected =
                  scopeType === "app" && appId === id;

                return (
                  <button
                    key={id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setScopeType("app");
                      setAppId(id);
                      setScopePickerOpen(false);
                      setDragPercent(0);
                      setResult(null);
                      setError("");
                    }}
                    className={
                      "flex w-full items-center justify-between gap-3 " +
                      "rounded-lg px-3 py-3 text-left text-xs transition " +
                      (selected
                        ? "bg-color_3 font-semibold text-color_4"
                        : "text-color_5 hover:bg-color_1 hover:text-color_4")
                    }
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Layers size={15} className="shrink-0" />
                      <span className="truncate">{app.name}</span>
                    </span>

                    <span
                      className={
                        "shrink-0 rounded-full px-2.5 py-1 " +
                        "text-[10px] font-semibold " +
                        (selected
                          ? "bg-emerald-500/10 text-emerald-700 " +
                            "dark:text-emerald-400"
                          : "bg-color_3 text-color_5")
                      }
                    >
                      {selected
                        ? (
                          <>
                            <Check
                              size={11}
                              className="mr-1 inline"
                            />
                            Selected
                          </>
                        )
                        : "Available"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    ),
    [
      missingSelection,
      scopePickerOpen,
      scopeType,
      appId,
      busy,
    ]
  );

  const confirmControl = useMemo(
    () => (
      <MigrationConfirmSlider
        canRun={canRun}
        canInteract={canInteract}
        scopeSelected={scopeType === "all" || (scopeType === "app" && Boolean(appId))}
        operationLabel={operationLabel}
        selectedAction={selectedAction}
        dragPercent={dragPercent}
        setDragPercent={setDragPercent}
        busy={busy}
        loading={loading}
        mode={mode}
        targetsLength={targets.length}
        onFinishDrag={finishDrag}
      />
    ),
    [
      canRun,
      canInteract,
      scopeType,
      appId,
      operationLabel,
      selectedAction,
      dragPercent,
      busy,
      loading,
      mode,
      targets.length,
      finishDrag,
    ]
  );

  const monitor = useMemo(
    () => (
      <MigrationMonitor
        busy={busy}
        progress={progress}
        progressSteps={progressSteps}
        error={error}
        result={result}
        mode={mode}
        source={source}
        targets={targets}
        scopeLabel={scopeLabel}
        onReset={resetMigrationMonitor}
        confirmControl={confirmControl}
        scopeControl={scopeControl}
      />
    ),
    [busy, progress, progressSteps, error, result, mode, source, targets, scopeLabel, resetMigrationMonitor, confirmControl, scopeControl]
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
        @keyframes migration-missing-pulse {
          0%, 100% { box-shadow: 0 0 0 1px rgba(239,68,68,.18), 0 0 0 0 rgba(239,68,68,0); border-color: rgba(239,68,68,.45); }
          35%, 70% { box-shadow: 0 0 0 3px rgba(239,68,68,.14), 0 0 0 7px rgba(239,68,68,.06); border-color: rgb(239,68,68); }
        }
        .migration-missing { animation: migration-missing-pulse 600ms ease-in-out 2; }
        @media (prefers-reduced-motion: reduce) { .migration-liquid, .migration-liquid-track, .migration-missing { animation: none; transition: none; } }
      `}</style>

      <div className={embedded ? "w-full" : "mx-auto max-w-[1440px]"}>
        <div className="overflow-hidden rounded-[24px] border border-color_3 bg-color_2 shadow-sm sm:rounded-[28px]">

          {!embedded && error && !result && <div role="alert" className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300 sm:mx-7"><CircleAlert size={17} className="mt-0.5 shrink-0"/>{error}</div>}

          <div className="grid min-w-0 grid-cols-1">
            <section className="min-w-0 space-y-6 px-5 py-5 sm:px-7 sm:py-6 lg:px-7 lg:py-7">
              <div className="grid min-w-0 gap-4 md:grid-cols-2">
                <div ref={sourceCardRef} tabIndex={-1} className={"relative flex min-h-[190px] min-w-0 flex-col rounded-2xl border p-4 outline-none transition-colors sm:min-h-[198px] sm:p-5 " + (sourceConnected ? "border-emerald-500/35 bg-emerald-500/[0.045]" : "border-color_3 bg-color_1/50") + (missingSelection === "source" ? " migration-missing" : "")}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-extrabold tracking-[0.2em] text-color_5">FROM</span>
                    <ConnectionStatusPill state={source ? connectionStates[source] : "not-selected"}/>
                  </div>
                  <div className="mt-5 flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 bg-color_2 text-color_5"><Database size={20}/></div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-color_5">Source database</p>
                      <p className="mt-1 truncate text-lg font-bold tracking-tight text-color_4">{sourceInfo?.name ?? "Choose a database"}</p>
                    </div>
                    <DatabaseSizeCylinder
                      bytes={sourceSize?.estimatedBytes}
                      fillLevel={getTankFillLevel(sourceSize?.estimatedBytes)}
                      accent="blue"
                      status={sourceSize?.status}
                    />
                  </div>
                  <div className="relative mt-auto pt-5">
                    <button type="button" aria-expanded={sourcePickerOpen} onClick={() => { setSourcePickerOpen((open) => !open); setDestinationPickerOpen(false); }} disabled={loading || busy} className="flex w-full items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-3.5 py-3 text-left text-xs font-semibold text-color_4 shadow-sm transition hover:border-color_5 disabled:opacity-60">
                      <span className="inline-flex min-w-0 items-center gap-2"><Database size={15} className="shrink-0 text-color_5"/><span className="truncate">{sourceInfo ? "Change source database" : "Select source database"}</span></span>
                      <ArrowRight size={14} className="shrink-0 rotate-90 text-color_5"/>
                    </button>
                    {sourcePickerOpen && <div role="listbox" aria-label="Choose source database" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-60 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-2 shadow-xl">
                      {inventory.map((item) => {
                        const disabled = loading || busy;
                        return <button key={item.key} type="button" role="option" aria-selected={source === item.key} disabled={disabled} onClick={() => { chooseSource(item.key); setSourcePickerOpen(false); }} className={"flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-xs transition " + (source === item.key ? "bg-color_3 font-semibold text-color_4" : "text-color_5 hover:bg-color_1 hover:text-color_4") + (disabled ? " cursor-not-allowed opacity-40" : "")}>
                          <span className="flex min-w-0 items-center gap-2.5"><Database size={15} className="shrink-0"/><span className="truncate">{item.name}</span></span>
                          <ConnectionStatusPill state={connectionStates[item.key] ?? "unknown"}/>
                        </button>;
                      })}
                    </div>}
                  </div>
                </div>

                <div ref={destinationCardRef} tabIndex={-1} className={"relative flex min-h-[190px] min-w-0 flex-col rounded-2xl border p-4 outline-none transition-colors sm:min-h-[198px] sm:p-5 " + (destinationStatus === "connected" ? "border-emerald-500/35 bg-emerald-500/[0.045]" : "border-color_3 bg-color_1/50") + (missingSelection === "destination" ? " migration-missing" : "")}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-extrabold tracking-[0.2em] text-color_5">TO</span>
                    <ConnectionStatusPill state={destinationStatus}/>
                  </div>
                  {mode === "delete" ? <div className="mt-5 flex flex-1 items-center gap-3 rounded-xl border border-dashed border-color_3 bg-color_2/60 p-4 text-xs text-color_5"><Trash2 size={18} className="shrink-0"/>Delete runs on the source database only. No destination is needed.</div> : <>
                    <div className="mt-5 flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 bg-color_2 text-color_5"><Database size={20}/></div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-color_5">Destination</p>
                        {targets.length ? <div className="mt-1 flex min-w-0 flex-wrap gap-2">
                          {targets.map((key) => {
                            const info = inventory.find((item) => item.key === key);
                            return <span key={key} className="max-w-full truncate text-lg font-bold tracking-tight text-color_4">{info?.name ?? LABELS[key]}</span>;
                          })}
                        </div> : <p className="mt-1 text-lg font-bold tracking-tight text-color_4">Choose a database</p>}
                      </div>
                      <DatabaseSizeCylinder
                        bytes={destinationSize}
                        fillLevel={getTankFillLevel(destinationSize)}
                        accent="green"
                        status={destinationSizeStatus}
                      />
                    </div>
                    <div className="relative mt-auto pt-5">
                      <button type="button" aria-expanded={destinationPickerOpen} onClick={() => { setDestinationPickerOpen((open) => !open); setSourcePickerOpen(false); }} disabled={loading || busy} className="flex w-full items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-3.5 py-3 text-left text-xs font-semibold text-color_4 shadow-sm transition hover:border-color_5 disabled:opacity-60">
                        <span className="inline-flex min-w-0 items-center gap-2"><Database size={15} className="shrink-0 text-color_5"/><span className="truncate">{targets.length ? "Manage destination databases" : "Select destination database"}</span></span>
                        <ArrowRight size={14} className="shrink-0 rotate-90 text-color_5"/>
                      </button>
                      {destinationPickerOpen && <div role="listbox" aria-label="Choose destination databases" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-2 shadow-xl">
                        {inventory.map((item) => {
                          const checked = targets.includes(item.key);
                          const disabled = loading || busy || item.key === source || (!checked && targets.length >= 2);
                          return <button key={item.key} type="button" role="option" aria-selected={checked} disabled={disabled} onClick={() => { toggleTarget(item.key, !checked); setDestinationPickerOpen(false); }} className={"flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-xs transition " + (checked ? "bg-color_3 font-semibold text-color_4" : "text-color_5 hover:bg-color_1 hover:text-color_4") + (disabled ? " cursor-not-allowed opacity-40" : "")}>
                            <span className="flex min-w-0 items-center gap-2.5"><Database size={15} className="shrink-0"/><span className="truncate">{item.name}</span></span>
                            <ConnectionStatusPill state={connectionStates[item.key] ?? "unknown"}/>
                          </button>;
                        })}
                        <p className="px-3 pb-1 pt-2 text-[10px] text-color_5">Select up to two databases. Connection status is checked before migration.</p>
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
                    <button type="button" disabled={busy} onClick={() => { setScopeType("all"); setAppPickerOpen(false); setResult(null); }} className={"rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition " + (scopeType === "all" ? "border-color_6 bg-color_6/10 text-color_4 shadow-sm" : "border-color_3 bg-color_2 text-color_5 hover:bg-color_1")}>
                      <span className="block">Full database</span><span className="mt-1 block text-[10px] font-normal opacity-75">All collections</span>
                    </button>
                    <button type="button" disabled={busy} onClick={() => { setScopeType("app"); setAppPickerOpen(false); setResult(null); }} className={"rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition " + (scopeType === "app" ? "border-color_6 bg-color_6/10 text-color_4 shadow-sm" : "border-color_3 bg-color_2 text-color_5 hover:bg-color_1")}>
                      <span className="block">One mini-app</span><span className="mt-1 block text-[10px] font-normal opacity-75">Selected app only</span>
                    </button>
                  </div>
                </div>
                {scopeType === "app" && <div className="mt-4 border-t border-color_3 pt-4">
                  <label className="mb-2 block text-[11px] font-semibold tracking-wide text-color_5">SELECT MINI-APP</label>
                  <div className="relative">
                    <button type="button" aria-haspopup="listbox" aria-expanded={appPickerOpen} disabled={busy} onClick={() => setAppPickerOpen((open) => !open)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-left text-sm font-semibold text-color_4 shadow-sm transition hover:border-color_5 focus:outline-none focus:ring-2 focus:ring-color_6/20 disabled:opacity-60">
                      <span className="flex min-w-0 items-center gap-2.5"><Layers size={16} className="shrink-0 text-color_5"/><span className="truncate">{MINI_APP_SWITCHES[appId]?.name ?? "Choose a mini-app"}</span></span>
                      <ChevronDown size={16} className={"shrink-0 text-color_5 transition-transform " + (appPickerOpen ? "rotate-180" : "")}/>
                    </button>
                    {appPickerOpen && <div role="listbox" aria-label="Choose mini-app" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-2 shadow-xl">
                      {Object.entries(MINI_APP_SWITCHES).map(([id, app]) => {
                        const selected = appId === id;
                        return <button key={id} type="button" role="option" aria-selected={selected} onClick={() => { setAppId(id); setResult(null); setAppPickerOpen(false); }} className={"flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-xs transition " + (selected ? "bg-color_3 font-semibold text-color_4" : "text-color_5 hover:bg-color_1 hover:text-color_4")}>
                          <span className="flex min-w-0 items-center gap-2.5"><Layers size={15} className="shrink-0"/><span className="truncate">{app.name}</span></span>
                          <span className={"shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold " + (selected ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-color_3 text-color_5")}>{selected ? <><Check size={11} className="mr-1 inline"/>Selected</> : "Available"}</span>
                        </button>;
                      })}
                    </div>}
                  </div>
                  <p className="mt-2 text-[10px] text-color_5">Only the collections linked to this mini-app are included.</p>
                </div>}
                {mode !== "delete" && targets.length === 1 && <label className="mt-4 flex w-full items-start gap-2 border-t border-color_3 pt-4 text-[11px] leading-5 text-color_5">
                  <input type="checkbox" checked={switchActive} onChange={(event) => setSwitchActive(event.target.checked)} disabled={busy} className="mt-0.5"/>
                  Also make the destination the active MainApp database
                </label>}
              </div>

              <MigrationConfirmSlider
                canRun={canRun}
                canInteract={canInteract}
                scopeSelected={scopeType === "all" || (scopeType === "app" && Boolean(appId))}
                operationLabel={operationLabel}
                selectedAction={selectedAction}
                dragPercent={dragPercent}
                setDragPercent={setDragPercent}
                busy={busy}
                loading={loading}
                mode={mode}
                targetsLength={targets.length}
                onFinishDrag={finishDrag}
              />
            </section>

          </div>
          <div className="border-t border-color_3 bg-color_1/40 xl:hidden">{monitor}</div>
        </div>
      </div>
    </div>
  );
}