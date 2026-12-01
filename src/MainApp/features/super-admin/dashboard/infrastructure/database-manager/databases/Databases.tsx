"use client";

import {
  Activity,
  CheckCircle2,
  CircleAlert,
  Power,
  PowerOff,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type {
  DatabaseInventoryItem,
  DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";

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

// Keep record counts readable without changing the saved inventory values.
function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

// Show provider status and actions without adding a visual card design.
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

  return (
    <div data-inspector-name="SA-DATABASE-MANAGER-DATABASES-VIEW">
      <div>
        <div>
          <h2>Connected databases</h2>
          <p>
            Enable, disable and test the database providers available to this
            platform.
          </p>
        </div>

        <button type="button" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <p>
        MainApp currently uses{" "}
        <strong>{DATABASE_LABELS[activeDatabase]}</strong>. That provider
        cannot be disabled until MainApp is switched to another enabled
        database.
      </p>

      {notice && <div role="status">{notice}</div>}
      {error && <div role="alert">{error}</div>}

      {loading ? (
        <div>Loading database connections…</div>
      ) : (
        <div>
          {inventory.map((item) => {
            const enabled = available.includes(item.key);
            const assigned = assignedCount(item.key);
            const test = testStates[item.key];
            const sizeBytes = databaseSizes[item.key]?.estimatedBytes;
            const connected = enabled && item.connected;
            const isActive = item.key === activeDatabase;

            return (
              <section
                key={item.key}
                data-inspector-name="SA-DATABASE-PROVIDER-CARD"
              >
                <div>
                  <div>
                    <h3>{item.name}</h3>
                    <p>{assigned} mini apps connected</p>
                    <p>{formatCount(item.recordCount)} records</p>
                    <p>Storage: {formatDatabaseBytes(sizeBytes)}</p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => onTest(item.key)}
                      disabled={busy !== "" || !item.configured}
                      aria-label="Test database connection"
                    >
                      <Activity size={23} />
                      {busy === "test:" + item.key
                        ? "Testing..."
                        : "Test Connection"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggle(item.key)}
                      disabled={
                        busy !== "" ||
                        (!item.configured && !enabled) ||
                        (!enabled && isActive)
                      }
                      aria-label={
                        enabled ? "Disable database" : "Enable database"
                      }
                      aria-pressed={enabled}
                    >
                      {enabled ? <Power size={23} /> : <PowerOff size={23} />}
                      {busy === item.key
                        ? "Saving..."
                        : "Power " + (enabled ? "ON" : "OFF")}
                    </button>
                  </div>

                  <div>
                    {!enabled
                      ? "Disabled"
                      : item.connected
                        ? "Connected"
                        : "Not connected"}
                  </div>
                </div>

                {(isActive || (assigned > 0 && !enabled) || test) && (
                  <div>
                    {isActive && (
                      <p>
                        <ShieldCheck size={14} />
                        Active database for MainApp
                      </p>
                    )}

                    {assigned > 0 && !enabled && (
                      <div role="alert">
                        {assigned} mini-app(s) still point to this database.
                        They remain assigned until you manually reassign them.
                      </div>
                    )}

                    {test && (
                      <p role="status">
                        {test.ok ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <CircleAlert size={14} />
                        )}
                        {test.message}
                      </p>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <p>
        Turning a database off does not move or delete data. Mini-app
        assignments stay as they are until you change them.
      </p>
    </div>
  );
}
