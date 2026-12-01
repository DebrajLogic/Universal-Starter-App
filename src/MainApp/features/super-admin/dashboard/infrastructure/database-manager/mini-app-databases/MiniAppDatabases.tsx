"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Database,
  LoaderCircle,
} from "lucide-react";
import { FeedbackMessage } from "@/shared/FeedbackMessage";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import type {
  DatabaseInventoryItem,
  DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";
import { Notice, Panel, StatusPill } from "../shared/DatabaseManagerUI";

// =============================================================================
// TYPES (Keep each mini-app assignment tied to a real provider)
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
  detail: string;
};

type DatabaseDropdownProps = {
  value: DatabaseKey;
  options: DatabaseOption[];
  disabled: boolean;
  onSelect: (database: DatabaseKey) => void;
};

// =============================================================================
// DATABASE PICKER (Show clear choices without a plain browser select menu)
// =============================================================================

// Give admins a custom menu that shows provider names and connection state.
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

  // Close the menu when the user clicks outside or presses Escape.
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

  // Save the chosen provider and close the menu right away.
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
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_1 px-3.5 py-2.5 text-left text-sm text-color_4 shadow-sm transition hover:border-color_5 hover:bg-color_2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_6/50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-color_2 text-color_5">
            <Database size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold">
              {selectedName}
            </span>
            <span className="mt-0.5 block text-xs text-color_5">
              {disabled ? "Saving assignment…" : "Choose a database"}
            </span>
          </span>
        </span>
        {disabled ? (
          <LoaderCircle
            size={17}
            className="shrink-0 animate-spin text-color_5"
            aria-hidden="true"
          />
        ) : (
          <ChevronDown
            size={17}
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
          aria-label="Available databases"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-72 overflow-y-auto rounded-xl border border-color_3 bg-color_1 p-1.5 shadow-xl"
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
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-color_2 focus-visible:bg-color_2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-color_3 bg-color_2 text-color_5">
                    <Database size={15} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-color_4">
                      {option.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-color_5">
                      {optionStatus}
                    </span>
                  </span>
                </span>
                {selectedOption && (
                  <Check
                    size={17}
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

// =============================================================================
// MAIN VIEW (Show every mini-app and its connected database at a glance)
// =============================================================================

type Props = {
  inventory: DatabaseInventoryItem[];
  available: DatabaseKey[];
  activeDatabase: DatabaseKey;
  miniApps: Record<string, MiniAppSetting>;
  loading: boolean;
  busy: string;
  error: string;
  notice: string;
  onAssign: (appId: string, database: DatabaseKey) => void;
  onDismissNotice: () => void;
  onDismissError: () => void;
};

// Keep mini-app assignments separate from provider controls for easier navigation.
export function MiniAppDatabases({
  inventory,
  available,
  activeDatabase,
  miniApps,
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
    detail: item.detail,
  }));

  return (
    <div
      className="space-y-5 sm:space-y-6"
      data-inspector-name="SA-DATABASE-MANAGER-MINI-APP-DATABASES-VIEW"
    >
      {/* ========================================================================= */}
      {/* PAGE HEADER (Explain the task without technical descriptions)             */}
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
      {/* FEEDBACK (Keep save results visible, then clear them automatically)       */}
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
      {/* APP ASSIGNMENTS (Make the connected database the main focus of each card) */}
      {/* ========================================================================= */}
      {loading ? (
        <Panel>
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-color_5">
            <LoaderCircle
              size={18}
              className="animate-spin"
              aria-hidden="true"
            />
            Loading mini-app assignments…
          </div>
        </Panel>
      ) : (
        <section
          className="grid grid-cols-1 gap-3 xl:grid-cols-2"
          aria-label="Mini-app database assignments"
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

            return (
              <Panel
                key={appId}
                className={
                  "min-w-0 " +
                  (blocked
                    ? "border-amber-500/40"
                    : "transition-colors hover:border-color_5")
                }
              >
                {/* App name and health stay together for quick scanning. */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-color_4">
                      {app.name}
                    </h3>
                    <p className="mt-1 text-xs text-color_5">
                      Database assignment
                    </p>
                  </div>
                  <StatusPill good={!blocked}>
                    {blocked ? "Action needed" : "Connected"}
                  </StatusPill>
                </div>

                {/* Show the assigned provider before asking the admin to change it. */}
                <div className="mt-4 rounded-xl border border-color_3 bg-color_2/60 p-3.5 sm:p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-color_5">
                    Connected database
                  </p>
                  <div className="mt-2 flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-color_3 bg-color_1 text-color_4">
                      <Database size={19} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-color_4">
                        {provider?.name ?? assigned}
                      </p>
                      <p className="mt-0.5 text-xs text-color_5">
                        {providerConnected
                          ? "Connection verified"
                          : providerEnabled
                            ? "Provider is not connected"
                            : "Provider is disabled"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Keep provider changes clear and easy to use on small screens. */}
                <div className="mt-4 space-y-2">
                  <label className="block text-xs font-semibold text-color_5">
                    Change database
                  </label>
                  <DatabaseDropdown
                    value={assigned}
                    options={databaseOptions}
                    disabled={saving}
                    onSelect={(database) => onAssign(appId, database)}
                  />
                </div>

                {/* Explain the exact issue and keep the existing safety rule. */}
                {blocked && (
                  <div className="mt-3">
                    <Notice danger>
                      {providerEnabled
                        ? (provider?.name ?? assigned) + " is not connected."
                        : (provider?.name ?? assigned) + " is disabled."}{" "}
                      This mini-app has no working database. Choose another
                      enabled, connected provider.
                    </Notice>
                  </div>
                )}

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
              </Panel>
            );
          })}
        </section>
      )}

      {/* ========================================================================= */}
      {/* SAFETY NOTE (Reassure admins that one app change never changes the others) */}
      {/* ========================================================================= */}
      <p className="text-xs leading-5 text-color_5">
        Changing one mini-app database does not change the database used by
        MainApp or any other mini-app. Disabled or disconnected providers
        cannot be selected.
      </p>
    </div>
  );
}
