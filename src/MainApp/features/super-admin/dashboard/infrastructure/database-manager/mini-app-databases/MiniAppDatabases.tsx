"use client";

import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import type { DatabaseInventoryItem, DatabaseKey } from "@/MainApp/shared/db-migration.actions";
import { Notice, Panel, StatusPill } from "../shared/DatabaseManagerUI";

type MiniAppSetting = {
  enabled: boolean;
  database: DatabaseKey;
  auth: "local_session";
};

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
};

// Keep mini-app assignments separate from provider controls for easier navigation.
export function MiniAppDatabases({
  inventory, available, activeDatabase, miniApps, loading, busy,
  error, notice, onAssign,
}: Props) {
  return (
    <div className="space-y-4" data-inspector-name="SA-DATABASE-MANAGER-MINI-APP-DATABASES-VIEW">
      <div>
        <h2 className="text-lg font-semibold text-color_4">App databases</h2>
        <p className="mt-1 text-sm text-color_5">Choose which database each mini-app uses. The system never switches an app automatically.</p>
      </div>
      {notice && <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <Notice danger>{error}</Notice>}
      {loading ? <Panel>Loading mini-app assignments…</Panel> : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {Object.entries(MINI_APP_SWITCHES).map(([appId, app]) => {
            const setting = miniApps[appId];
            const assigned = setting?.database ?? activeDatabase;
            const availableNow = available.includes(assigned);
            const connected = inventory.find((item) => item.key === assigned)?.connected ?? false;
            const blocked = !availableNow || !connected;
            return (
              <Panel key={appId} className={blocked ? "animate-pulse border-2 border-red-500 motion-reduce:animate-none" : ""}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="font-semibold text-color_4">{app.name}</h3><p className="mt-1 text-xs text-color_5">{app.description}</p></div>
                  <StatusPill good={!blocked}>{blocked ? "Action needed" : "Ready"}</StatusPill>
                </div>
                {blocked && <div className="mt-3"><Notice danger>
                  {!availableNow ? assigned + " is turned off." : assigned + " is not connected."}
                  {" "}This mini-app has no working database. Choose another enabled database or turn this one on.
                </Notice></div>}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label className="min-w-0 flex-1">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-color_5">Assigned database</span>
                    <select value={assigned} disabled={busy === "app:" + appId}
                      onChange={(event) => onAssign(appId, event.target.value as DatabaseKey)}
                      className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm text-color_4">
                      {inventory.map((item) => <option key={item.key} value={item.key}
                        disabled={!available.includes(item.key) || !item.connected}>
                        {item.name}{!available.includes(item.key) ? " · disabled" : !item.connected ? " · unavailable" : ""}
                      </option>)}
                    </select>
                  </label>
                  <span className="text-xs text-color_5 sm:pt-5">{busy === "app:" + appId ? "Saving…" : "Saved assignment"}</span>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
