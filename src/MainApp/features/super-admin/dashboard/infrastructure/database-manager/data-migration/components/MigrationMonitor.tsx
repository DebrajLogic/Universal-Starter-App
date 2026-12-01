"use client";

import { Fragment } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Clock3,
  Database,
  RefreshCw,
  XCircle,
  Trash2,
} from "lucide-react";
import type { DatabaseKey } from "@/MainApp/shared/db-migration.actions";
import type {
  ManagedDatabaseOperationResult,
  ManagedMigrationMode,
  MigrationProgress,
} from "../actions/database-migration.actions";
import MigrationStatus from "./MigrationStatus";

const ACTIONS: Array<{ id: ManagedMigrationMode; label: string }> = [
  { id: "copy", label: "Copy" },
  { id: "move", label: "Move" },
  { id: "update", label: "Update" },
  { id: "delete", label: "Delete" },
];

const LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite",
  mongodb: "MongoDB",
};

function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

export type MigrationMonitorProps = {
  busy: boolean;
  progress: MigrationProgress | null;
  progressSteps: MigrationProgress[];
  error: string;
  result: ManagedDatabaseOperationResult | null;
  mode: ManagedMigrationMode;
  source: DatabaseKey | "";
  targets: DatabaseKey[];
  scopeLabel: string;
  onReset: () => void;
  confirmControl: ReactNode;
  scopeControl: ReactNode;
};

export default function MigrationMonitor({
  busy,
  progress,
  progressSteps,
  error,
  result,
  mode,
  source,
  targets,
  scopeLabel,
  onReset,
  confirmControl,
  scopeControl,
}: MigrationMonitorProps) {
  const completedCount = result?.results.reduce((sum, item) => sum + item.transferredCount, 0) ?? 0;
  const failedCollections = result?.results.filter((item) => item.status === "failed") ?? [];
  const completedCollections = result?.results.filter((item) => item.status !== "failed") ?? [];
  const hasPartialResult = Boolean(result && !result.ok && completedCollections.length > 0);
  const selectedAction = ACTIONS.find((item) => item.id === (result?.mode ?? mode)) ?? ACTIONS[0];
  const resultMessage = result?.ok
    ? (result.mode ?? mode) === "delete"
      ? "The selected source data has been deleted and verified."
      : (result.mode ?? mode) === "move"
        ? "The destination was verified and the source cleanup is complete."
        : (result.mode ?? mode) === "update"
          ? "Matching destination records were updated. Destination-only records remain."
          : "Your data has been copied. The original source data remains untouched."
    : result
      ? (result.mode ?? mode) === "move"
        ? "The move stopped before it could finish. Check each collection before retrying."
        : "The operation stopped. Some earlier collections may already have changed."
      : error;

  const displayMode = result?.mode ?? mode;
  const displaySource = result?.sourceKey ?? source;
  const displayTargets = result?.targetKeys ?? targets;
  const hasSourceDatabase = Boolean(displaySource);
  const hasDestinationDatabase = displayTargets.length > 0;
  const hasBothDatabases = hasSourceDatabase && hasDestinationDatabase;
  const showConnectionPreview = !busy && !result && !error && (hasSourceDatabase || hasDestinationDatabase);
  const flowTargets: Array<DatabaseKey | ""> = displayMode === "delete"
    ? []
    : displayTargets.length ? displayTargets : [""];
  const flowTone = displayMode === "copy"
    ? "text-emerald-600"
    : displayMode === "move"
      ? "text-blue-500"
      : displayMode === "update"
        ? "text-amber-600"
        : "text-red-600";
  const flowLabel = displayMode === "delete"
    ? "Deleting"
    : displayMode === "move"
      ? "Moving"
      : displayMode === "update"
        ? "Updating"
        : "Copying";

  return (
    <aside
      data-component-id="SA-MIGRATION-MONITOR"
      className="h-full min-h-0 min-w-0 overflow-visible bg-color_1 p-4 sm:p-5 xl:p-0"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-color_5">Live status</p>
        <div className="flex items-center gap-2">
          {busy
            ? <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">Running</span>
            : result?.ok
              ? <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Completed</span>
              : result || error
                ? <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-600 dark:text-red-400">Needs attention</span>
                : <span className="rounded-full bg-color_3 px-2.5 py-1 text-[11px] font-medium text-color_5">Ready</span>}

        </div>
      </div>

      <div className="my-5 border-t border-color_3" />

      {(busy || showConnectionPreview) && (hasSourceDatabase || hasDestinationDatabase) && (
        <div className="mb-1 rounded-2xl border border-color_3 bg-color_2/60 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-color_5">
              {displayMode === "delete" ? "Source cleanup" : busy ? "Data flow" : "Database connections"}
            </p>
            <span className={`text-[10px] font-semibold ${flowTone}`}>
              {busy ? flowLabel : displayMode === "delete" ? "Source connected" : hasBothDatabases ? "Both connected" : "Waiting for database"}
            </span>
          </div>
          <div className={displayMode === "delete"
            ? "grid grid-cols-[minmax(0,1fr)_minmax(48px,0.8fr)] items-center gap-1.5 sm:gap-2"
            : "grid grid-cols-[minmax(0,1fr)_minmax(48px,0.8fr)_minmax(0,1fr)] items-center gap-1.5 sm:gap-2"}>
            <div
              className={`flex min-h-[66px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2 text-center ${displaySource ? "border-color_3 bg-color_1" : "border-dashed border-color_3 bg-color_1/30"} ${displayMode === "delete" && displaySource ? "migration-source-emptying" : ""}`}
              style={flowTargets.length > 1 ? { gridRow: `1 / span ${flowTargets.length}` } : undefined}
            >
              {displaySource && (
                <>
                  <Database size={19} className={`${flowTone} ${displayMode === "delete" ? "migration-source-icon" : ""}`}/>
                  <span className="w-full truncate text-[11px] font-semibold text-color_4">{LABELS[displaySource]}</span>
                  <span className="text-[9px] uppercase tracking-wide text-color_5">{displayMode === "delete" ? "Deleting data" : "Source"}</span>
                </>
              )}
            </div>
            {displayMode === "delete" ? (
              <div className="flex h-[66px] min-w-0 items-center justify-center text-red-600" aria-hidden="true">
                <div className="migration-delete-lane relative h-8 w-full overflow-hidden">
                  {busy && (
                    <>
                      <span className="migration-delete-packet migration-delete-packet--two"/>
                      <span className="migration-delete-packet migration-delete-packet--three"/>
                      <span className="migration-delete-packet"/>
                    </>
                  )}
                </div>
              </div>
            ) : flowTargets.map((targetKey, index) => (
              <Fragment key={targetKey || `destination-${index}`}>
                <div className={`flex h-[66px] min-w-0 items-center justify-center ${flowTone}`} aria-hidden="true">
                  <div className="relative h-8 w-full">
                    <span className="absolute left-0 right-2 top-1/2 h-px -translate-y-1/2 bg-current opacity-50"/>
                    {busy && (
                      <>
                        <span className="migration-flow-packet migration-flow-packet--two"/>
                        <span className="migration-flow-packet migration-flow-packet--three"/>
                        <span className="migration-flow-packet"/>
                      </>
                    )}
                    <ArrowRight size={15} strokeWidth={2.5} className="absolute right-0 top-1/2 -translate-y-1/2 bg-color_2"/>
                  </div>
                </div>
                <div className={`flex min-h-[66px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2 text-center ${targetKey ? "border-color_3 bg-color_1" : "border-dashed border-color_3 bg-color_1/30"}`}>
                  {targetKey && (
                    <>
                      <Database size={19} className={flowTone}/>
                      <span className="w-full truncate text-[11px] font-semibold text-color_4">{LABELS[targetKey]}</span>
                      <span className="text-[9px] uppercase tracking-wide text-color_5">Destination</span>
                    </>
                  )}
                </div>
              </Fragment>
            ))}
          </div>
        </div>
      )}

      {showConnectionPreview && scopeControl}

      <style jsx>{`
        .migration-flow-packet {
          position: absolute;
          left: 0;
          top: 50%;
          width: 6px;
          height: 6px;
          border-radius: 2px;
          background: currentColor;
          opacity: 0;
          transform: translateY(-50%);
          animation: migration-packet-travel 1.35s linear infinite;
        }
        .migration-flow-packet--two { animation-delay: -0.45s; }
        .migration-flow-packet--three { animation-delay: -0.9s; }
        .migration-delete-lane::before {
          content: "";
          position: absolute;
          left: 0;
          top: 50%;
          width: 100%;
          height: 1px;
          background: currentColor;
          opacity: .2;
          transform: translateY(-50%);
        }
        .migration-delete-packet {
          position: absolute;
          left: 0;
          top: 50%;
          width: 6px;
          height: 6px;
          border-radius: 2px;
          background: currentColor;
          opacity: 0;
          transform: translateY(-50%);
          animation: migration-delete-disappear 1.15s ease-in infinite;
        }
        .migration-delete-packet--two { animation-delay: -0.38s; }
        .migration-delete-packet--three { animation-delay: -0.76s; }
        .migration-source-emptying { animation: migration-source-empty 2.2s ease-in-out infinite; }
        .migration-source-icon { animation: migration-source-icon-empty 2.2s ease-in-out infinite; }
        @keyframes migration-source-empty {
          0%, 100% { border-color: rgba(220,38,38,.35); background: rgba(220,38,38,.035); }
          50% { border-color: rgba(220,38,38,.12); background: rgba(220,38,38,.01); }
        }
        @keyframes migration-source-icon-empty {
          0%, 100% { opacity: 1; }
          50% { opacity: .28; }
        }
        @keyframes migration-delete-disappear {
          0% { left: 0; opacity: 0; transform: translateY(-50%) scale(.7); }
          14% { opacity: 1; }
          78% { opacity: .8; }
          100% { left: calc(100% - 6px); opacity: 0; transform: translateY(-50%) scale(.25); }
        }
        @keyframes migration-packet-travel {
          0% { left: 0; opacity: 0; }
          12% { opacity: 1; }
          88% { opacity: 1; }
          100% { left: calc(100% - 18px); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .migration-flow-packet,
          .migration-delete-packet,
          .migration-source-emptying,
          .migration-source-icon { display: none; animation: none; }
        }
      `}</style>

      {!busy && (result || error) ? (
        <div className={`mb-1 flex flex-col items-center gap-2 rounded-2xl border p-4 text-center ${result?.ok ? "border-emerald-500/20 bg-emerald-500/5" : "border-red-500/20 bg-red-500/5"}`}>
          {result?.ok ? (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><Check size={28}/></div>
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-600"><XCircle size={30}/></div>
          )}
          <h3 className={`text-sm font-semibold ${result?.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
            {result?.ok ? "Operation successful" : hasPartialResult ? "Partially completed" : "Operation needs attention"}
          </h3>
          <p className="max-w-xs text-xs leading-5 text-color_5">{resultMessage || error}</p>
        </div>
      ) : !busy && !showConnectionPreview ? (
        <div className="mb-1 rounded-2xl border border-color_3 bg-color_2/60 px-4 py-5 text-center">
          <h3 className="text-sm font-semibold text-color_4">Ready when you are</h3>
          <p className="mt-1 text-xs leading-5 text-color_5">Set up your migration and slide to confirm. The operation status appears here.</p>
        </div>
      ) : null}

      {busy || (progress && (result || error)) ? (
        <MigrationStatus
          progress={progress}
          steps={progressSteps}
          running={busy}
        />
      ) : null}

      {!busy && (result || error) ? (
        <div className="mb-4 min-w-0 rounded-xl border border-color_3 bg-color_2/60 p-3">
          <button
            type="button"
            onClick={onReset}
            className={
              "flex w-full items-center justify-center gap-2 rounded-lg " +
              "border border-color_3 bg-color_1 px-4 py-3 text-xs " +
              "font-semibold text-color_4 transition hover:border-color_5 " +
              "hover:bg-color_3 focus:outline-none focus:ring-2 " +
              "focus:ring-color_6/30"
            }
          >
            <RefreshCw size={14}/>
            Reset
          </button>
          <p className="mt-2 text-center text-[10px] leading-4 text-color_5">
            Clear the previous result and return to the confirmation slider.
          </p>
        </div>
      ) : !busy ? (
        <div className="mb-4 min-w-0">{confirmControl}</div>
      ) : null}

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
        <div className="mt-4 flex items-center gap-2 text-[11px] text-color_5"><Clock3 size={13}/> Reset clears this result and restores the confirmation slider.</div>
      )}
    </aside>
  );
}
