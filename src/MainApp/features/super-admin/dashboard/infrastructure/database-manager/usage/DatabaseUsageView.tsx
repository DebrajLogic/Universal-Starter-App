"use client";

// =============================================================================
// IMPORTS
// =============================================================================

import {
  Activity,
  AlertTriangle,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import type { DatabaseKey } from "@/MainApp/shared/db-migration.actions";

// =============================================================================
// TYPES
// =============================================================================

export type DatabaseUsageResponse = {
  ok: boolean;
  usage?: Record<string, {
    configured: boolean;
    enabled: boolean;
    estimatedBytes: number | null;
    records: number;
    collections: number;
    calculatedAt?: number | null;
    updatedAt?: number | null;
    status?: string;
    note: string;
  }>;
  byApp?: Array<{
    database: DatabaseKey;
    appId: string;
    bytes: number;
    records: number;
  }>;
  note?: string;
  autoCalculate?: boolean;
  error?: string;
};

export type DatabaseRequestMetrics = {
  ok: boolean;
  total: number;
  successful: number;
  failed: number;
  averageMs: number;
  p95Ms: number;
  series: Array<{
    hour: string;
    total: number;
    counts: Record<DatabaseKey, number>;
  }>;
  byDatabase: Record<DatabaseKey, {
    total: number;
    successful: number;
    failed: number;
    averageMs: number;
    p95Ms: number;
  }>;
  byOperation: Record<"read" | "create" | "update" | "delete", number>;
  byApp: Array<{
    appId: string;
    provider: DatabaseKey;
    total: number;
  }>;
  note: string;
};

type Props = {
  usage: DatabaseUsageResponse | null;
  requestMetrics: DatabaseRequestMetrics | null;
  usageLoading: boolean;
  autoCalculate: boolean;
  calculating: boolean;
  error: string;
  onRefresh: () => void;
  onChangeAutoCalculate: (enabled: boolean) => void;
  onCalculate: () => void;
};

// =============================================================================
// HELPERS
// =============================================================================

// Format counts with commas so large numbers are easy to scan.
function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

// Show a readable size without hiding small database totals.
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

// Give the overall average a simple guide, not a strict service promise.
function getOverallHealth(milliseconds: number) {
  if (milliseconds <= 250) {
    return {
      label: "Healthy",
      className: "text-emerald-700 dark:text-emerald-400",
    };
  }

  if (milliseconds <= 1000) {
    return {
      label: "Needs attention",
      className: "text-amber-700 dark:text-amber-400",
    };
  }

  return {
    label: "Slow",
    className: "text-red-700 dark:text-red-400",
  };
}

// Use different guide values because local and cloud databases differ.
function getProviderHealth(
  provider: DatabaseKey,
  milliseconds: number
) {
  const limits: Record<DatabaseKey, { healthy: number; slow: number }> = {
    "local-json": { healthy: 100, slow: 300 },
    appwrite: { healthy: 500, slow: 1500 },
    mongodb: { healthy: 250, slow: 750 },
  };

  const limit = limits[provider];

  if (milliseconds <= limit.healthy) {
    return {
      label: "Healthy",
      className: "text-emerald-700 dark:text-emerald-400",
    };
  }

  if (milliseconds <= limit.slow) {
    return {
      label: "Needs attention",
      className: "text-amber-700 dark:text-amber-400",
    };
  }

  return {
    label: "Slow",
    className: "text-red-700 dark:text-red-400",
  };
}

// Turn saved scan states into plain labels.
function getStorageStatus(
  status: string | undefined,
  configured: boolean,
  calculating: boolean
) {
  if (!configured) return "Not configured";
  if (calculating) return "Calculating";
  if (status === "needs-recalculation") return "Needs recalculation";
  if (status === "ready") return "Up to date";
  return "Not calculated";
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * COMPONENT INSPECTOR:
 * Keep this label in sync with the Database Usage View.
 */
export default function DatabaseUsageView({
  usage,
  requestMetrics,
  usageLoading,
  autoCalculate,
  calculating,
  error,
  onRefresh,
  onChangeAutoCalculate,
  onCalculate,
}: Props) {
  // Keep the same provider order used by the existing usage dashboard.
  const databaseKeys: DatabaseKey[] = [
    "local-json",
    "appwrite",
    "mongodb",
  ];

  const databaseLabels: Record<DatabaseKey, string> = {
    "local-json": "Local JSON",
    appwrite: "Appwrite Cloud",
    mongodb: "MongoDB Atlas",
  };

  const usageRows = usage?.usage
    ? Object.entries(usage.usage) as Array<
        [DatabaseKey, NonNullable<DatabaseUsageResponse["usage"]>[string]]
      >
    : [];

  const series = requestMetrics?.series ?? [];
  const maxRequests = Math.max(
    1,
    ...series.map((item) => item.total)
  );

  // Keep the same provider colours used by the earlier request graph.
  const databaseColors: Record<DatabaseKey, string> = {
    "local-json": "bg-sky-500",
    appwrite: "bg-violet-500",
    mongodb: "bg-emerald-500",
  };

  const responseHealth = getOverallHealth(
    requestMetrics?.averageMs ?? 0
  );

  // Reuse the two visible request counts so all three cards agree.
  const successfulRequests = requestMetrics?.successful ?? 0;
  const failedRequests = requestMetrics?.failed ?? 0;
  const totalRequests = successfulRequests + failedRequests;

  // Keep two decimal places so a few failures never look like 100%.
  const successRate = totalRequests
    ? ((successfulRequests / totalRequests) * 100).toFixed(2)
    : null;

  // Build one request lookup for every app and database pair.
  const requestCounts = new Map<string, number>();
  for (const item of requestMetrics?.byApp ?? []) {
    requestCounts.set(
      item.provider + ":" + item.appId,
      item.total
    );
  }

  return (
    <div
      className="space-y-4"
      data-inspector-name="SA-MAINAPP-DATABASE-USAGE-VIEW"
      data-source={
        "src/MainApp/features/super-admin/dashboard/infrastructure/" +
        "database-manager/DatabaseUsageView.tsx"
      }
    >
      {/* ================================================================ */}
      {/* HEADER BAR (Title and refresh action) */}
      {/* ================================================================ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-color_4">
            Database usage
          </h2>
          <p className="mt-1 text-sm text-color_5">
            See storage estimates and database requests.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={usageLoading}
          className="
            inline-flex items-center gap-2 rounded-lg
            border border-color_3 px-3 py-2 text-xs
            font-semibold text-color_4 hover:bg-color_2
            disabled:opacity-50
          "
        >
          <RefreshCw
            size={14}
            className={usageLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="
            flex items-start gap-2 rounded-lg border
            border-red-500/40 bg-red-500/5 p-3
            text-sm text-red-700 dark:text-red-300
          "
        >
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {/* ================================================================ */}
      {/* AUTO SIZE CONTROL (Existing calculation settings) */}
      {/* ================================================================ */}
      <section
        className="
          rounded-xl border border-color_3
          bg-color_1 p-4 sm:p-5
        "
      >
        <div
          className="
            flex flex-col gap-3 sm:flex-row
            sm:items-center sm:justify-between
          "
        >
          <div>
            <h3 className="font-semibold text-color_4">
              Automatic size calculation
            </h3>
            <p className="mt-1 text-xs text-color_5">
              Create a baseline for new or stale databases when
              Database Manager opens. Saved totals update after writes.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autoCalculate}
            onClick={() => onChangeAutoCalculate(!autoCalculate)}
            className={`
              inline-flex min-w-24 items-center justify-center
              gap-2 rounded-full px-3 py-2 text-xs
              font-semibold transition
              ${autoCalculate
                ? "bg-emerald-600 text-white"
                : "border border-color_3 bg-color_2 text-color_5"}
            `}
          >
            {autoCalculate
              ? <ToggleRight size={16} />
              : <ToggleLeft size={16} />}
            {autoCalculate ? "ON" : "OFF"}
          </button>
        </div>

        {calculating ? (
          <p
            role="status"
            className="
              mt-3 flex items-center gap-2
              text-xs text-color_5
            "
          >
            <RefreshCw size={14} className="animate-spin" />
            Scanning connected databases…
            You can keep using the other tabs.
          </p>
        ) : !autoCalculate ? (
          <button
            type="button"
            onClick={onCalculate}
            className="
              mt-4 flex w-full items-center justify-center
              gap-2 rounded-xl border border-color_6
              bg-color_6 px-4 py-3 text-sm font-semibold
              text-white shadow-[0_5px_0_rgba(0,0,0,0.22)]
              transition-all duration-150 hover:brightness-110
              active:translate-y-1
              active:shadow-[0_1px_0_rgba(0,0,0,0.22)]
            "
          >
            <Activity size={17} />
            Calculate database size
          </button>
        ) : (
          <p className="mt-3 text-xs text-color_5">
            Automatic calculation is enabled. Saved database totals
            are reused until a full recalculation is needed.
          </p>
        )}
      </section>

      {/* ================================================================ */}
      {/* REQUEST SUMMARY (Success, failure and speed) */}
      {/* ================================================================ */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <section
          className="
            rounded-xl border border-color_3
            bg-color_1 p-4 sm:p-5
          "
        >
          <p className="text-xs text-color_5">
            Requests · Last 24 hours
          </p>
          <p className="mt-2 text-2xl font-semibold text-color_4">
            {formatCount(totalRequests)}
          </p>
          <p className="mt-1 text-xs text-color_5">
            {totalRequests
              ? successRate + "% success rate"
              : "No requests yet"}
          </p>
        </section>

        <section
          className="
            rounded-xl border border-color_3
            bg-color_1 p-4 sm:p-5
          "
        >
          <p className="text-xs text-color_5">
            Successful requests
          </p>
          <p
            className="
              mt-2 text-2xl font-semibold
              text-emerald-700 dark:text-emerald-400
            "
          >
            {formatCount(requestMetrics?.successful ?? 0)}
          </p>
          <p className="mt-1 text-xs text-color_5">
            Database calls completed
          </p>
        </section>

        <section
          className="
            rounded-xl border border-color_3
            bg-color_1 p-4 sm:p-5
          "
        >
          <p className="text-xs text-color_5">
            Failed requests
          </p>
          <p
            className="
              mt-2 text-2xl font-semibold
              text-red-700 dark:text-red-400
            "
          >
            {formatCount(requestMetrics?.failed ?? 0)}
          </p>
          <p className="mt-1 text-xs text-color_5">
            Database calls that failed
          </p>
        </section>

        <section
          className="
            rounded-xl border border-color_3
            bg-color_1 p-4 sm:p-5
          "
        >
          <p className="text-xs text-color_5">
            Average response
          </p>
          <p className="mt-2 text-2xl font-semibold text-color_4">
            {requestMetrics?.total
              ? requestMetrics.averageMs + " ms"
              : "No data"}
          </p>
          <p
            className={`
              mt-1 text-xs font-semibold
              ${responseHealth.className}
            `}
          >
            {requestMetrics?.total
              ? responseHealth.label
              : "Waiting for requests"}
          </p>
          <p className="mt-1 text-xs text-color_5">
            P95: {requestMetrics?.total
              ? requestMetrics.p95Ms + " ms"
              : "—"}
          </p>
        </section>
      </div>

      <p className="text-[11px] text-color_5">
        Response labels are guides, not provider service promises.
        The overall guide is Healthy up to 250 ms, Needs attention
        up to 1,000 ms, and Slow above 1,000 ms.
      </p>

      {/* ================================================================ */}
      {/* ================================================================ */}
      {/* REQUEST CHART (Shows each database's requests by hour) */}
      {/* ================================================================ */}
      <section
        className="
          rounded-xl border border-color_3
          bg-color_1 p-4 sm:p-5
        "
      >
        <div
          className="
            flex flex-wrap items-center justify-between gap-3
          "
        >
          <div>
            <h3 className="font-semibold text-color_4">
              Database requests
            </h3>
            <p className="mt-1 text-xs text-color_5">
              Requests by database · Last 24 hours.
            </p>
          </div>

          {/* Each colour points to one database provider. */}
          <div className="flex flex-wrap gap-3">
            {databaseKeys.map((key) => (
              <span
                key={key}
                className="
                  inline-flex items-center gap-1.5
                  text-[11px] text-color_5
                "
              >
                <span
                  className={
                    "h-2.5 w-2.5 rounded-sm " +
                    databaseColors[key]
                  }
                />
                {databaseLabels[key]}
              </span>
            ))}
          </div>
        </div>

        {series.some((item) => item.total > 0) ? (
          <div className="mt-5">
            <div
              className="
                flex h-44 items-end gap-1
                border-b border-color_3 pb-2
              "
            >
              {series.map((item, index) => (
                <div
                  key={index}
                  className="
                    flex h-full min-w-0 flex-1
                    items-end justify-center gap-px
                  "
                  title={item.hour + ": " + item.total + " requests"}
                >
                  {databaseKeys.map((key) => {
                    const count = item.counts[key];
                    const height = count
                      ? Math.max(4, (count / maxRequests) * 100)
                      : 0;

                    return (
                      <div
                        key={key}
                        className={
                          "w-full max-w-3 rounded-t-sm " +
                          databaseColors[key]
                        }
                        style={{ height: height + "%" }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>

            <div
              className="
                mt-2 flex justify-between
                text-[10px] text-color_5
              "
            >
              <span>{series[0]?.hour}</span>
              <span>{series[6]?.hour}</span>
              <span>{series[12]?.hour}</span>
              <span>{series[18]?.hour}</span>
              <span>{series[23]?.hour}</span>
            </div>
          </div>
        ) : (
          <div
            className="
              mt-5 rounded-lg border border-dashed
              border-color_3 p-8 text-center
              text-sm text-color_5
            "
          >
            <Activity size={22} className="mx-auto mb-2" />
            No database requests have been recorded
            in the last 24 hours.
          </div>
        )}

        <p className="mt-3 text-[11px] text-color_5">
          {requestMetrics?.note ??
            "Request history is saved by the shared server adapter."}
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead
              className="border-b border-color_3 text-color_5"
            >
              <tr>
                <th className="py-2 pr-3">Database</th>
                <th className="py-2 pr-3">Requests</th>
                <th className="py-2 pr-3">Failed</th>
                <th className="py-2 pr-3">Average</th>
                <th className="py-2 pr-3">P95</th>
                <th className="py-2">P95 health</th>
              </tr>
            </thead>
            <tbody>
              {databaseKeys.map((key) => {
                const item = requestMetrics?.byDatabase[key];
                const health = getProviderHealth(
                  key,
                  item?.p95Ms ?? 0
                );

                return (
                  <tr
                    key={key}
                    className="
                      border-b border-color_3 last:border-0
                    "
                  >
                    <td className="py-2 pr-3">
                      {databaseLabels[key]}
                    </td>
                    <td className="py-2 pr-3">
                      {formatCount(item?.total ?? 0)}
                    </td>
                    <td
                      className="
                        py-2 pr-3 font-medium
                        text-red-700 dark:text-red-400
                      "
                    >
                      {formatCount(item?.failed ?? 0)}
                    </td>
                    <td className="py-2 pr-3">
                      {item?.averageMs ?? 0} ms
                    </td>
                    <td className="py-2 pr-3">
                      {item?.p95Ms ?? 0} ms
                    </td>
                    <td
                      className={
                        "py-2 font-semibold " + health.className
                      }
                    >
                      {item?.total ? health.label : "No data"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["read", "create", "update", "delete"] as const).map(
            (operation) => (
              <div
                key={operation}
                className="rounded-lg bg-color_2 p-3"
              >
                <p className="text-[11px] capitalize text-color_5">
                  {operation} operations
                </p>
                <p className="mt-1 text-lg font-semibold text-color_4">
                  {formatCount(
                    requestMetrics?.byOperation?.[operation] ?? 0
                  )}
                </p>
              </div>
            )
          )}
        </div>
        <p className="mt-3 text-[11px] text-color_5">
          Health uses P95 time. Guides: Local JSON is Healthy up to
          100 ms and Slow above 300 ms; Appwrite is Healthy up to
          500 ms and Slow above 1,500 ms; MongoDB is Healthy up to
          250 ms and Slow above 750 ms. Values between those limits
          need attention.
        </p>
        <p className="mt-2 text-[11px] text-color_5">
          Times include provider lookup and size-tracking work.
        </p>
      </section>

      {/* STORAGE CARDS (Database size is the main visual number) */}
      {/* ================================================================ */}
      <section
        className="
          rounded-xl border border-color_3
          bg-color_1 p-4 sm:p-5
        "
      >
        <h3 className="font-semibold text-color_4">
          Storage by database
        </h3>
        <p className="mt-1 text-xs text-color_5">
          Estimated size of record data across every collection
          the connected adapter can read.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {usageRows.map(([key, item]) => {
            const storageStatus = getStorageStatus(
              item.status,
              item.configured,
              calculating
            );

            const statusClass = storageStatus === "Up to date"
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : storageStatus === "Needs recalculation"
                ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                : storageStatus === "Calculating"
                  ? "bg-sky-500/10 text-sky-700 dark:text-sky-400"
                  : "bg-color_2 text-color_5";

            return (
              <div
                key={key}
                className="
                  rounded-lg border border-color_3
                  p-3 sm:p-4
                "
              >
                <div
                  className="
                    flex flex-wrap items-center
                    justify-between gap-2
                  "
                >
                  <span className="text-sm font-semibold text-color_4">
                    {databaseLabels[key]}
                  </span>
                  <span
                    className={`
                      inline-flex rounded-full px-2.5 py-1
                      text-xs font-medium
                      ${item.enabled && item.configured
                        ? "bg-emerald-500/10 text-emerald-700 " +
                          "dark:text-emerald-400"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400"}
                    `}
                  >
                    {!item.configured
                      ? "Not configured"
                      : item.enabled
                        ? "Enabled"
                        : "Disabled"}
                  </span>
                </div>

                <p className="mt-3 text-xs text-color_5">
                  Estimated database data size
                </p>
                <p
                  className="
                    mt-1 text-3xl font-semibold
                    tracking-tight text-color_4 sm:text-4xl
                  "
                >
                  {formatBytes(item.estimatedBytes)}
                </p>

                <div
                  className="
                    mt-3 flex flex-wrap items-center
                    justify-between gap-2
                  "
                >
                  <span className="text-[11px] text-color_5">
                    {formatCount(item.records)} records
                  </span>
                  <span className="text-[11px] text-color_5">
                    {formatCount(item.collections)} collections
                  </span>
                </div>

                <div className="mt-3">
                  <span
                    className={`
                      inline-flex rounded-full px-2.5 py-1
                      text-xs font-medium ${statusClass}
                    `}
                  >
                    {storageStatus}
                  </span>
                </div>

                <p className="mt-2 text-[11px] text-color_5">
                  {item.calculatedAt
                    ? "Last full scan: " +
                      new Date(item.calculatedAt).toLocaleString()
                    : "No full scan has run yet."}
                </p>

                {item.updatedAt &&
                  item.updatedAt !== item.calculatedAt && (
                    <p className="mt-1 text-[11px] text-color_5">
                      Last updated:{" "}
                      {new Date(item.updatedAt).toLocaleString()}
                    </p>
                  )}

                <p className="mt-2 text-[11px] leading-5 text-color_5">
                  {item.note}
                </p>
              </div>
            );
          })}
        </div>

        {usage?.byApp && usage.byApp.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <h4 className="mb-2 text-sm font-semibold text-color_4">
              Record data by app
            </h4>
            <p className="mb-2 text-[11px] text-color_5">
              App sizes come from the same scan as database totals and
              stay in sync with tracked record changes. Request counts cover
              the last 24 hours.
            </p>

            <table className="w-full min-w-[560px] text-left text-xs">
              <thead
                className="border-b border-color_3 text-color_5"
              >
                <tr>
                  <th className="py-2 pr-3">Mini-app</th>
                  <th className="py-2 pr-3">Database</th>
                  <th className="py-2 pr-3">Records</th>
                  <th className="py-2 pr-3">Estimated size</th>
                  <th className="py-2">Requests · 24h</th>
                </tr>
              </thead>
              <tbody>
                {usage.byApp.map((item) => {
                  const requestKey = item.database + ":" + item.appId;
                  const requests = requestCounts.get(requestKey) ?? 0;

                  return (
                    <tr
                      key={requestKey}
                      className="
                        border-b border-color_3 last:border-0
                      "
                    >
                      <td className="py-2 pr-3">
                        {item.appId === "main-app"
                          ? "MainApp"
                          : MINI_APP_SWITCHES[item.appId]?.name ??
                            item.appId}
                      </td>
                      <td className="py-2 pr-3">
                        {databaseLabels[item.database]}
                      </td>
                      <td className="py-2 pr-3">
                        {formatCount(item.records)}
                      </td>
                      <td className="py-2 pr-3">
                        {formatBytes(item.bytes)}
                      </td>
                      <td className="py-2">
                        {formatCount(requests)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-3 text-[11px] text-color_5">
          {usage?.note}
        </p>
      </section>
    </div>
  );
}
