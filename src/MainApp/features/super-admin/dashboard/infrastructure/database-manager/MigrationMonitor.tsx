"use client";

import { Fragment } from "react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Clock3,
  Database,
  LoaderCircle,
  X,
  XCircle,
  Trash2,
} from "lucide-react";
import type { DatabaseKey } from "@/MainApp/shared/db-migration.actions";
import type {
  ManagedDatabaseOperationResult,
  ManagedMigrationMode,
} from "./database-migration.actions";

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
  error: string;
  result: ManagedDatabaseOperationResult | null;
  mode: ManagedMigrationMode;
  source: DatabaseKey | "";
  targets: DatabaseKey[];
  scopeLabel: string;
  onDismiss: () => void;
};

export default function MigrationMonitor({
  busy,
  error,
  result,
  mode,
  source,
  targets,
  scopeLabel,
  onDismiss,
}: MigrationMonitorProps) {
  const completedCount = result?.results.reduce((sum, item) => sum + item.transferredCount, 0) ?? 0;
  const failedCollections = result?.results.filter((item) => item.status === "failed") ?? [];
  const completedCollections = result?.results.filter((item) => item.status !== "failed") ?? [];
  const hasPartialResult = Boolean(result && !result.ok && completedCollections.length > 0);
  const selectedAction = ACTIONS.find((item) => item.id === (result?.mode ?? mode)) ?? ACTIONS[0];
  const runningLabel: Record<ManagedMigrationMode, string> = { copy: "Copying", move: "Moving", update: "Updating", delete: "Deleting" };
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
  const flowTargets: Array<DatabaseKey | "delete" | ""> = displayMode === "delete"
    ? ["delete"]
    : displayTargets.length ? displayTargets : [""];
  const flowTone = busy ? "text-blue-500" : result?.ok ? "text-emerald-600" : result || error ? "text-red-600" : "text-color_5";

  return (
    <aside className="min-w-0 bg-color_1 p-4 sm:p-5 xl:h-full xl:min-h-[620px] xl:p-0" aria-live="polite">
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
          {!busy && (result || error) && <button type="button" onClick={onDismiss} aria-label="Dismiss migration result" title="Dismiss result" className="rounded-lg p-1.5 text-color_5 transition hover:bg-color_3 hover:text-color_4"><X size={15}/></button>}
        </div>
      </div>

      <div className="my-5 border-t border-color_3" />

      {displaySource && (
        <div className="mb-1 rounded-2xl border border-color_3 bg-color_2/60 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-color_5">
              {displayMode === "delete" ? "Source cleanup" : "Data flow"}
            </p>
            <span className={`text-[10px] font-semibold ${flowTone}`}>
              {busy ? "Transferring" : result?.ok ? "Verified" : result || error ? "Stopped" : "Ready"}
            </span>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(48px,0.8fr)_minmax(0,1fr)] items-center gap-1.5 sm:gap-2">
            <div
              className="flex min-h-[66px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-color_3 bg-color_1 px-1.5 py-2 text-center"
              style={flowTargets.length > 1 ? { gridRow: `1 / span ${flowTargets.length}` } : undefined}
            >
              <Database size={19} className={flowTone}/>
              <span className="w-full truncate text-[11px] font-semibold text-color_4">{displaySource ? LABELS[displaySource] : "Not selected"}</span>
              <span className="text-[9px] uppercase tracking-wide text-color_5">Source</span>
            </div>
            {flowTargets.map((targetKey, index) => (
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
                <div className="flex min-h-[66px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-color_3 bg-color_1 px-1.5 py-2 text-center">
                  {targetKey === "delete"
                    ? <Trash2 size={19} className={flowTone}/>
                    : <Database size={19} className={flowTone}/>}
                  <span className="w-full truncate text-[11px] font-semibold text-color_4">
                    {targetKey === "delete" ? "Source cleanup" : targetKey ? LABELS[targetKey] : "Choose destination"}
                  </span>
                  <span className="text-[9px] uppercase tracking-wide text-color_5">
                    {targetKey === "delete" ? "Delete" : targetKey ? "Destination" : "Not selected"}
                  </span>
                </div>
              </Fragment>
            ))}
          </div>
        </div>
      )}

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
        @keyframes migration-packet-travel {
          0% { left: 0; opacity: 0; }
          12% { opacity: 1; }
          88% { opacity: 1; }
          100% { left: calc(100% - 18px); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .migration-flow-packet { display: none; }
        }
      `}</style>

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
          {busy ? `${runningLabel[mode]} data` : result?.ok ? "Operation successful" : hasPartialResult ? "Partially completed" : result || error ? "Operation needs attention" : "Ready when you are"}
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
}
