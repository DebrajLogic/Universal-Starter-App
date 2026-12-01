"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Database,
  HardDrive,
  LoaderCircle,
} from "lucide-react";
import { FeedbackMessage } from "@/shared/FeedbackMessage";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import type {
  DatabaseInventoryItem,
  DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";
import { Notice, StatusPill } from "../shared/DatabaseManagerUI";

// =============================================================================
// TYPES (Keep every assignment linked to a supported database)
// =============================================================================

type MiniAppSetting = {
  enabled: boolean;
  database: DatabaseKey;
  auth: "local_session";
};

type DatabaseOption = {
  key: DatabaseKey;
  name: string;
  enabled: boolean;
  connected: boolean;
};

type DatabaseDropdownProps = {
  value: DatabaseKey;
  options: DatabaseOption[];
  disabled: boolean;
  onSelect: (database: DatabaseKey) => void;
};

// =============================================================================
// DATABASE PICKER (Use the same clear selector style as Data Migration)
// =============================================================================

// Show each provider's name and connection state before an admin selects it.
function DatabaseDropdown({
  value,
  options,
  disabled,
  onSelect,
}: DatabaseDropdownProps) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.key === value);
  const selectedName = selected?.name ?? value;

  // Close the menu when the admin clicks outside or presses Escape.
  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  // Save the selected provider and close the menu right away.
  function chooseDatabase(database: DatabaseKey) {
    onSelect(database);
    setOpen(false);
  }

  return (
    <div
      ref={dropdownRef}
      className="relative min-w-0"
      data-inspector-name="SA-MINI-APP-DATABASE-SELECTOR"
    >
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_2 px-3.5 py-3 text-left text-xs font-semibold text-color_4 shadow-sm transition hover:border-color_5 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          <Database
            size={15}
            className="shrink-0 text-color_5"
            aria-hidden="true"
          />
          <span className="truncate">
            {disabled ? "Saving assignment…" : selectedName}
          </span>
        </span>
        {disabled ? (
          <LoaderCircle
            size={15}
            className="shrink-0 animate-spin text-color_5"
            aria-hidden="true"
          />
        ) : (
          <ChevronDown
            size={15}
            className={
              "shrink-0 text-color_5 transition-transform " +
              (open ? "rotate-180" : "")
            }
            aria-hidden="true"
          />
        )}
      </button>

      {open && !disabled && (
        <div
          role="listbox"
          aria-label={"Choose database for " + selectedName}
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-color_3 bg-color_2 p-2 shadow-xl"
        >
          {options.map((option) => {
            const selectedOption = option.key === value;
            const unavailable = !option.enabled || !option.connected;
            const optionStatus = !option.enabled
              ? "Provider disabled"
              : !option.connected
                ? "Connection unavailable"
                : "Ready to use";

            return (
              <button
                key={option.key}
                type="button"
                role="option"
                aria-selected={selectedOption}
                disabled={unavailable}
                onClick={() => chooseDatabase(option.key)}
                className={
                  "flex w-full items-center justify-between gap-3 rounded-lg " +
                  "px-3 py-3 text-left text-xs transition " +
                  (selectedOption
                    ? "bg-color_3 font-semibold text-color_4"
                    : "text-color_5 hover:bg-color_1 hover:text-color_4") +
                  (unavailable ? " cursor-not-allowed opacity-40" : "")
                }
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Database size={15} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-color_4">
                      {option.name}
                    </span>
                    <span className="mt-1 block text-[10px] text-color_5">
                      {optionStatus}
                    </span>
                  </span>
                </span>
                {selectedOption && (
                  <Check
                    size={16}
                    className="shrink-0 text-color_6"
                    aria-label="Currently assigned"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Format the saved app size without starting another database scan.
function formatStorageBytes(value: number | null | undefined) {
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

// =============================================================================
// MINI-APP DATABASE VIEW (Show each app's database in a familiar FROM / TO card)
// =============================================================================

type Props = {
  inventory: DatabaseInventoryItem[];
  available: DatabaseKey[];
  activeDatabase: DatabaseKey;
  miniApps: Record<string, MiniAppSetting>;
  appUsage: Array<{
    database: DatabaseKey;
    appId: string;
    bytes: number;
    records: number;
  }>;
  loading: boolean;
  busy: string;
  error: string;
  notice: string;
  onAssign: (appId: string, database: DatabaseKey) => void;
  onDismissNotice: () => void;
  onDismissError: () => void;
};

// Keep the current assignment flow and only change how each app is displayed.
export function MiniAppDatabases({
  inventory,
  available,
  activeDatabase,
  miniApps,
  appUsage,
  loading,
  busy,
  error,
  notice,
  onAssign,
  onDismissNotice,
  onDismissError,
}: Props) {
  const databaseOptions = inventory.map((item) => ({
    key: item.key,
    name: item.name,
    enabled: available.includes(item.key),
    connected: item.connected,
  }));

  // Scale each mini-app cylinder against the largest saved mini-app total.
  const maxAppStorageBytes = Math.max(
    0,
    ...appUsage.map((item) => item.bytes),
  );

  return (
    <div
      className="space-y-5 sm:space-y-6"
      data-inspector-name="SA-DATABASE-MANAGER-MINI-APP-DATABASES-VIEW"
    >
      {/* ========================================================================= */}
      {/* PAGE HEADER (Keep the purpose clear without adding technical clutter)     */}
      {/* ========================================================================= */}
      <header>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-color_5">
          Infrastructure
        </p>
        <h2 className="text-xl font-semibold tracking-tight text-color_4 sm:text-2xl">
          Mini-app databases
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-color_5">
          See which database each app uses. Change an assignment without
          switching the database used by other apps.
        </p>
      </header>

      {/* ========================================================================= */}
      {/* FEEDBACK (Show save results, then clear them at the right time)            */}
      {/* ========================================================================= */}
      {notice && (
        <FeedbackMessage
          type="success"
          message={notice}
          onDismiss={onDismissNotice}
        />
      )}

      {error && (
        <FeedbackMessage
          type="error"
          message={error}
          onDismiss={onDismissError}
        />
      )}

      {/* ========================================================================= */}
      {/* APP CARDS (Use the same spacing, hierarchy, and selectors as FROM / TO)    */}
      {/* ========================================================================= */}
      {loading ? (
        <div className="rounded-2xl border border-color_3 bg-color_1 p-6">
          <div className="flex items-center justify-center gap-2 py-5 text-sm text-color_5">
            <LoaderCircle
              size={18}
              className="animate-spin"
              aria-hidden="true"
            />
            Loading mini-app assignments…
          </div>
        </div>
      ) : (
        <section
          className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2"
          aria-label="Mini-app database assignments"
          data-inspector-name="SA-MINI-APP-DATABASE-ASSIGNMENT-CARDS"
        >
          {Object.entries(MINI_APP_SWITCHES).map(([appId, app]) => {
            const setting = miniApps[appId];
            const assigned = setting?.database ?? activeDatabase;
            const provider = inventory.find(
              (item) => item.key === assigned,
            );
            const providerEnabled = available.includes(assigned);
            const providerConnected = provider?.connected ?? false;
            const blocked = !providerEnabled || !providerConnected;
            const saving = busy === "app:" + appId;
            // Match this app's saved size to the database it currently uses.
            const savedAppUsage = appUsage.find(
              (item) => item.appId === appId && item.database === assigned,
            );
            const appStorageBytes = savedAppUsage?.bytes ?? null;
            const storagePercent =
              appStorageBytes !== null && maxAppStorageBytes > 0
                ? Math.max(
                    8,
                    Math.round((appStorageBytes / maxAppStorageBytes) * 100),
                  )
                : 0;

            return (
              <article
                key={appId}
                className={
                  "relative flex min-h-[250px] min-w-0 flex-col rounded-2xl " +
                  "border p-4 outline-none transition-colors sm:min-h-[270px] " +
                  "sm:p-5 " +
                  (blocked
                    ? "border-amber-500/40 bg-amber-500/[0.035]"
                    : "border-color_3 bg-color_1/50 hover:border-color_5")
                }
                data-inspector-name="SA-MINI-APP-DATABASE-ASSIGNMENT-CARD"
              >
                {/* Keep the app name first, with its database selector below. */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-extrabold tracking-[0.2em] text-color_5">
                    MINI-APP
                  </span>
                  <StatusPill good={!blocked}>
                    {blocked ? "Action needed" : "Connected"}
                  </StatusPill>
                </div>

                <div className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:gap-5">
                  <div className="min-w-0">
                    <h3 className="break-words text-xl font-bold tracking-tight text-color_4 sm:text-2xl">
                      {app.name}
                    </h3>

                    {/* Show the active database inside the selector at all times. */}
                    <div className="relative mt-4">
                      <DatabaseDropdown
                        value={assigned}
                        options={databaseOptions}
                        disabled={saving}
                        onSelect={(database) => onAssign(appId, database)}
                      />
                    </div>
                  </div>

                  {/* Reuse the database tab's cylinder and saved-size display. */}
                  <div className="flex shrink-0 flex-col items-center gap-2">
                    <div
                      className="relative h-28 w-20 overflow-hidden rounded-[50%/14%] border-2 border-color_5/50 bg-color_3/40 shadow-inner sm:h-32 sm:w-24"
                      role="img"
                      aria-label={
                        "Storage used: " +
                        (appStorageBytes === null
                          ? "Not calculated"
                          : formatStorageBytes(appStorageBytes)) +
                        (storagePercent ? ", " + storagePercent + "% of the largest mini-app" : "")
                      }
                    >
                      <div
                        className="absolute inset-x-0 bottom-0 rounded-b-[50%/18%] rounded-t-[50%/18%] bg-color_6/70 transition-all duration-500"
                        style={{ height: storagePercent + "%" }}
                      />
                      <div className="absolute inset-x-0 top-0 h-3 rounded-[50%] border-b border-color_5/50 bg-color_2/80" />
                      <span className="absolute inset-0 z-10 flex items-center justify-center text-sm font-bold tabular-nums text-white drop-shadow sm:text-base">
                        {appStorageBytes === null ? "—" : storagePercent + "%"}
                      </span>
                    </div>
                    <span className="max-w-24 text-center text-xs font-semibold tabular-nums text-color_4">
                      {formatStorageBytes(appStorageBytes)}
                    </span>
                  </div>
                </div>

                {/* Explain the issue without hiding the current assignment. */}
                {blocked && (
                  <div className="mt-3">
                    <Notice danger>
                      {providerEnabled
                        ? (provider?.name ?? assigned) + " is not connected."
                        : (provider?.name ?? assigned) + " is disabled."}{" "}
                      Choose another enabled, connected provider.
                    </Notice>
                  </div>
                )}

                {/* Show progress while the existing save action is running. */}
                {saving && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-color_5">
                    <LoaderCircle
                      size={13}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    Saving this assignment…
                  </p>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* ========================================================================= */}
      {/* SAFETY NOTE (Make it clear that each app keeps its own assignment)         */}
      {/* ========================================================================= */}
      <p className="text-xs leading-5 text-color_5">
        Changing one mini-app database does not change the database used by
        MainApp or any other mini-app. Disabled or disconnected providers
        cannot be selected.
      </p>
    </div>
  );
}
