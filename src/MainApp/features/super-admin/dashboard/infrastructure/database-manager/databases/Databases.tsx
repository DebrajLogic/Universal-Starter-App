"use client";

import {
  AlertCircle,
  CheckCircle2,
  Database,
  HardDrive,
  Layers3,
  LoaderCircle,
  Power,
  RefreshCw,
  ShieldCheck,
  Wifi,
  XCircle,
} from "lucide-react";
import type {
  DatabaseInventoryItem,
  DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";

// =============================================================================
// TYPES (Keep the saved usage snapshot separate from live provider details)
// =============================================================================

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

// =============================================================================
// HELPERS (Show database numbers in a way that is easy to scan)
// =============================================================================

// Format saved storage without starting another database scan.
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

// Keep large record counts readable at a glance.
function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

// Give each connection state a clear, consistent visual signal.
function getStatusStyles(enabled: boolean, connected: boolean) {
  if (!enabled) {
    return "border-color_3 bg-color_2 text-color_5";
  }

  if (connected) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-400";
  }

  return "border-amber-500/30 bg-amber-500/10 text-amber-400";
}

// =============================================================================
// MAIN VIEW (Manage every database provider from one calm workspace)
// =============================================================================

// Show provider health, saved usage, and safe actions in one responsive view.
export function Databases(props: Props) {
  const {
    inventory,
    available,
    activeDatabase,
    databaseSizes,
    loading,
    busy,
    error,
    notice,
    testStates,
    onRefresh,
    onToggle,
    onTest,
    assignedCount,
  } = props;

  const enabledCount = inventory.filter((item) =>
    available.includes(item.key),
  ).length;

  const connectedCount = inventory.filter(
    (item) => available.includes(item.key) && item.connected,
  ).length;

  // Scale every storage cylinder against the largest saved provider total.
  const maxStorageBytes = Math.max(
    0,
    ...Object.values(databaseSizes).map((item) => item.estimatedBytes ?? 0),
  );

  return (
    <div
      className="space-y-5 sm:space-y-6"
      data-inspector-name="SA-DATABASE-MANAGER-DATABASES-VIEW"
    >
      {/* ========================================================================= */}
      {/* PAGE HEADER (Put the page purpose and refresh action in one clear row)    */}
      {/* ========================================================================= */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-color_5">
            <Database size={14} aria-hidden="true" />
            Infrastructure
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-color_4 sm:text-2xl">
            Connected databases
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">
            Monitor provider health, manage access, and review saved storage.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg border border-color_3 bg-color_2 px-3.5 text-sm font-medium text-color_4 transition hover:border-color_5 hover:bg-color_3 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          {loading ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <RefreshCw size={15} />
          )}
          {loading ? "Refreshing" : "Refresh"}
        </button>
      </header>

      {/* ========================================================================= */}
      {/* SUMMARY STRIP (Show the state of the provider setup before the card list) */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-color_3 bg-color_2/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-color_5">Providers enabled</p>
            <Layers3 size={16} className="text-color_5" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-color_4">
            {enabledCount}
            <span className="ml-1 text-sm font-normal text-color_5">
              / {inventory.length}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-color_3 bg-color_2/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-color_5">
              Active connections
            </p>
            <Wifi size={16} className="text-color_5" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-color_4">
            {connectedCount}
            <span className="ml-1 text-sm font-normal text-color_5">
              / {enabledCount} enabled
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-color_6/30 bg-color_6/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-color_5">
              MainApp database
            </p>
            <ShieldCheck
              size={16}
              className="text-color_6"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 truncate text-base font-semibold text-color_4">
            {DATABASE_LABELS[activeDatabase]}
          </p>
          <p className="mt-1 text-xs text-color_5">
            MainApp uses this provider · Protected
          </p>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* FEEDBACK (Keep results close to the controls that caused them)            */}
      {/* ========================================================================= */}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-400"
        >
          <CheckCircle2
            size={17}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <p>{notice}</p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-400"
        >
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <p>{error}</p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PROVIDER LIST (Give each database a compact, consistent control panel)    */}
      {/* ========================================================================= */}
      <section className="space-y-3" aria-label="Database providers">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-color_4">
            Database providers
          </h3>
          <p className="text-xs text-color_5">
            {inventory.length} {inventory.length === 1 ? "provider" : "providers"}
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-color_3 bg-color_2/60 px-4 py-10 text-center">
            <LoaderCircle
              size={22}
              className="mx-auto animate-spin text-color_5"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-color_5">
              Loading database providers…
            </p>
          </div>
        ) : inventory.length === 0 ? (
          <div className="rounded-xl border border-dashed border-color_3 px-4 py-10 text-center">
            <Database
              size={22}
              className="mx-auto text-color_5"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-color_4">
              No database providers found
            </p>
            <p className="mt-1 text-xs text-color_5">
              Refresh the list to check the provider settings again.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {inventory.map((item) => {
              const enabled = available.includes(item.key);
              const assigned = assignedCount(item.key);
              const test = testStates[item.key];
              const sizeBytes = databaseSizes[item.key]?.estimatedBytes;
              const storagePercent =
                sizeBytes !== null &&
                sizeBytes !== undefined &&
                maxStorageBytes > 0
                  ? Math.max(8, Math.round((sizeBytes / maxStorageBytes) * 100))
                  : 0;
              const isActive = item.key === activeDatabase;
              const isTesting = busy === "test:" + item.key;
              const isSaving = busy === item.key;
              const statusLabel = !enabled
                ? "Disabled"
                : item.connected
                  ? "Connected"
                  : "Not connected";

              return (
                <article
                  key={item.key}
                  className={
                    "flex min-w-0 flex-col rounded-xl border bg-color_2/70 p-4 " +
                    (isActive
                      ? "border-color_6/50 shadow-[inset_0_0_0_1px_var(--color-color_6)]"
                      : "border-color_3")
                  }
                  data-inspector-name="SA-DATABASE-PROVIDER-CARD"
                >
                  {/* Provider identity and live state stay together at the top. */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-color_3 bg-color_1 text-color_4">
                        <Database size={18} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-semibold text-color_4">
                          {item.name}
                        </h4>
                        <p className="mt-1 text-xs text-color_5">
                          {assigned} mini {assigned === 1 ? "app" : "apps"}{" "}
                          assigned
                        </p>
                      </div>
                    </div>

                    <span
                      className={
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium " +
                        getStatusStyles(enabled, item.connected)
                      }
                    >
                      <span
                        className={
                          "size-1.5 rounded-full " +
                          (!enabled
                            ? "bg-color_5"
                            : item.connected
                              ? "bg-emerald-400"
                              : "bg-amber-400")
                        }
                      />
                      {statusLabel}
                    </span>
                  </div>

                  {/* These figures use existing data; they do not trigger new scans. */}
                  <div className="mt-4 grid grid-cols-3 divide-x divide-color_3 rounded-lg border border-color_3 bg-color_1/60 py-3">
                    <div className="min-w-0 px-3">
                      <p className="text-[11px] text-color_5">Mini-apps</p>
                      <p className="mt-1 truncate text-sm font-semibold tabular-nums text-color_4">
                        {formatCount(assigned)}
                      </p>
                    </div>
                    <div className="min-w-0 px-3">
                      <p className="text-[11px] text-color_5">Records</p>
                      <p className="mt-1 truncate text-sm font-semibold tabular-nums text-color_4">
                        {formatCount(item.recordCount)}
                      </p>
                    </div>
                    <div className="min-w-0 px-3">
                      <p className="flex items-center gap-1 text-[11px] text-color_5">
                        <HardDrive size={11} aria-hidden="true" />
                        Storage
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <div
                          className="relative h-8 w-4 shrink-0 overflow-hidden rounded-full border border-color_5/40 bg-color_3/40"
                          aria-hidden="true"
                        >
                          <div
                            className="absolute inset-x-0 bottom-0 rounded-b-full bg-color_6/70 transition-all duration-500"
                            style={{ height: storagePercent + "%" }}
                          />
                        </div>
                        <p className="truncate text-sm font-semibold tabular-nums text-color_4">
                          {formatDatabaseBytes(sizeBytes)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Keep this information row the same height on every card. */}
                  <div
                    className={
                      "mt-3 flex min-h-[60px] items-center gap-2 rounded-lg border px-3 py-2.5 text-xs leading-5 " +
                      (isActive
                        ? "border-color_6/25 bg-color_6/5 text-color_6"
                        : !enabled && assigned > 0
                          ? "border-amber-500/25 bg-amber-500/5 text-amber-400"
                          : "border-color_3 bg-color_1/40 text-color_5")
                    }
                    role={!enabled && assigned > 0 ? "alert" : "note"}
                  >
                    {isActive ? (
                      <ShieldCheck
                        size={15}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                    ) : !enabled && assigned > 0 ? (
                      <AlertCircle
                        size={15}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Database
                        size={15}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <p>
                      {isActive
                        ? "Active database for MainApp. Switch MainApp to another enabled provider before disabling it."
                        : !enabled && assigned > 0
                          ? assigned +
                            " mini-app(s) still use this provider. Reassign them or re-enable this provider."
                          : enabled
                            ? "Available for mini-app assignments."
                            : "Disabled. Re-enable this provider before assigning mini-apps."}
                    </p>
                  </div>

                  {/* Keep test feedback in a reserved slot so cards do not jump. */}
                  <div className="mt-3 min-h-10">
                    {test && (
                      <div
                        role="status"
                        className={
                          "flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs leading-5 " +
                          (test.ok
                            ? "bg-emerald-500/5 text-emerald-400"
                            : "bg-red-500/5 text-red-400")
                        }
                      >
                        {test.ok ? (
                          <CheckCircle2
                            size={15}
                            className="mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            size={15}
                            className="mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <p>{test.message}</p>
                      </div>
                    )}
                  </div>

                  {/* Keep actions at the bottom so provider panels line up. */}
                  <div className="mt-4 flex flex-col gap-2 border-t border-color_3 pt-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => onTest(item.key)}
                      disabled={busy !== "" || !item.configured}
                      aria-label={"Test " + item.name + " connection"}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-color_3 bg-color_1 px-3 text-xs font-medium text-color_4 transition hover:border-color_5 hover:bg-color_3 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {isTesting ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Wifi size={14} />
                      )}
                      {isTesting ? "Testing connection…" : "Test connection"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggle(item.key)}
                      disabled={
                        busy !== "" ||
                        (!item.configured && !enabled) ||
                        (enabled && isActive)
                      }
                      aria-label={
                        (enabled ? "Disable " : "Enable ") + item.name
                      }
                      aria-pressed={enabled}
                      className={
                        "inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 " +
                        (enabled
                          ? "border border-red-500/25 bg-red-500/5 text-red-400 hover:bg-red-500/10"
                          : "border border-color_6/40 bg-color_6/10 text-color_6 hover:bg-color_6/15")
                      }
                    >
                      {isSaving ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Power size={14} />
                      )}
                      {isSaving
                        ? "Saving changes…"
                        : enabled
                          ? "Disable provider"
                          : "Enable provider"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SAFETY NOTE (Make it clear that switching off never deletes or moves data) */}
      {/* ========================================================================= */}
      <p className="flex items-start gap-2 text-xs leading-5 text-color_5">
        <ShieldCheck
          size={14}
          className="mt-0.5 shrink-0"
          aria-hidden="true"
        />
        Disabling a database does not delete or move its data. Mini-app
        assignments stay unchanged until you reassign them.
      </p>
    </div>
  );
}
