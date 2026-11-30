"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import { ActionButton } from "@/MainApp/ui/ActionButton";
import { MINI_APP_SWITCHES } from "@/mini-apps/mini_app_switches";
import {
  getDatabaseMigrationInventory,
  type DatabaseInventoryItem,
  type DatabaseKey,
} from "@/MainApp/shared/db-migration.actions";
import {
  runManagedDatabaseOperation,
  type ManagedDatabaseOperationResult,
  type ManagedMigrationMode,
} from "@/MainApp/features/super-admin/dashboard/infrastructure/database-manager/database-migration.actions";

const LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite Cloud",
  mongodb: "MongoDB Atlas",
};

function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

type Props = { embedded?: boolean };

export default function DatabaseMigrationStudio({ embedded = false }: Props) {
  const router = useRouter();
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
  const canRun = Boolean(
    source && sourceInfo?.connected &&
    (mode === "delete" || (
      targets.length > 0 &&
      targetInfos.length === targets.length &&
      targetInfos.every((item) => item.connected)
    )) &&
    (scopeType === "all" || appId) && !busy
  );

  function chooseSource(value: string) {
    const nextSource = value as DatabaseKey | "";
    setSource(nextSource);
    if (nextSource) setTargets((current) => current.filter((key) => key !== nextSource));
    setSwitchActive(false);
    setResult(null);
  }

  function toggleTarget(key: DatabaseKey, checked: boolean) {
    setTargets((current) => {
      if (!checked) return current.filter((item) => item !== key);
      if (key === source || current.includes(key) || current.length >= 2) return current;
      return [...current, key];
    });
    setSwitchActive(false);
    setResult(null);
  }

  async function activateTransfer() {
    if (!source) return;
    const scopeLabel = scopeType === "all" ? "the full database" : MINI_APP_SWITCHES[appId]?.name ?? appId;
    const operationWarnings: Record<ManagedMigrationMode, string> = {
      copy: "Copy writes every source record. Matching IDs are overwritten; destination-only records stay.",
      update: "Update changes only matching IDs already at the destination. Missing source IDs are skipped; destination-only records stay.",
      move: "Move transfers and verifies the data, then deletes it from the source. Pause app writes first.",
      delete: "Delete permanently removes the selected data from the source database. This cannot be undone.",
    };
    if ((mode === "move" || mode === "delete" || mode === "update") &&
      !window.confirm(mode.toUpperCase() + " " + scopeLabel + "? " + operationWarnings[mode] + " Continue?")) return;

    setError("");
    setResult(null);
    setBusy(true);
    try {
      const response = await runManagedDatabaseOperation({
        sourceKey: source,
        targetKeys: mode === "delete" ? [] : targets,
        mode,
        scope: scopeType === "all" ? { type: "all" } : { type: "app", appId },
        switchActive: switchActive && mode !== "delete" && targets.length === 1,
      });
      setResult(response);
      if (!response.ok) setError(response.error || "The operation failed. Check each collection status below.");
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

  const shellClass = embedded ? "space-y-5 text-color_4" : "min-h-screen bg-color_1 px-4 py-8 text-color_4 sm:px-6";

  return (
    <main className={shellClass}>
      <div className={embedded ? "w-full" : "mx-auto max-w-5xl"}>
        {!embedded && <Link href="/" className="inline-flex items-center gap-2 text-sm text-color_5 hover:text-color_4"><ArrowLeft size={16}/> MainApp dashboard</Link>}

        <div className={embedded ? "mb-2" : "mt-6"}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-color_6">Super Admin · Database Manager</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">{embedded ? "Move data between databases" : "Database Migration Studio"}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-color_5">Choose the source, choose the data scope, then select what happens to the records.</p>
        </div>

        <section className="grid gap-5 rounded-xl border border-color_3 bg-color_2 p-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-color_5">1. Source database</span>
            <select value={source} onChange={(event) => chooseSource(event.target.value)} disabled={loading || busy}
              className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm text-color_4">
              <option value="">Choose source</option>
              {inventory.map((item) => <option key={item.key} value={item.key} disabled={!item.connected}>{item.name}{item.connected ? "" : " · unavailable"}</option>)}
            </select>
            {sourceInfo && <span className="mt-2 block text-xs text-color_5">{formatCount(sourceInfo.collectionCount)} collections · {formatCount(sourceInfo.recordCount)} records · {sourceInfo.detail}</span>}
          </label>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-color_5">2. Data scope</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => { setScopeType("all"); setResult(null); }}
                className={"rounded-lg border px-3 py-2 text-xs font-semibold " + (scopeType === "all" ? "border-color_6 bg-color_6/10 text-color_4" : "border-color_3 text-color_5")}>Full database</button>
              <button type="button" disabled={busy} onClick={() => { setScopeType("app"); setResult(null); }}
                className={"rounded-lg border px-3 py-2 text-xs font-semibold " + (scopeType === "app" ? "border-color_6 bg-color_6/10 text-color_4" : "border-color_3 text-color_5")}>One mini-app</button>
            </div>
            {scopeType === "app" && (
              <select value={appId} onChange={(event) => { setAppId(event.target.value); setResult(null); }} disabled={busy}
                className="mt-2 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm text-color_4">
                {Object.entries(MINI_APP_SWITCHES).map(([id, app]) => <option key={id} value={id}>{app.name}</option>)}
              </select>
            )}
          </div>
        </section>

        <section className="mt-5 rounded-xl border border-color_3 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-color_5">3. Operation</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["copy", "move", "update", "delete"] as const).map((item) => (
              <button key={item} type="button" aria-pressed={mode === item} disabled={busy}
                onClick={() => { setMode(item); setSwitchActive(false); setResult(null); }}
                className={"rounded-lg border px-3 py-2.5 text-sm font-semibold capitalize transition " + (mode === item ? "border-color_6 bg-color_6 text-white" : "border-color_3 text-color_5 hover:bg-color_2")}>
                {item}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-color_5">
            {mode === "copy" && "Copy every source record to the destination. Matching IDs are overwritten; destination-only records remain."}
            {mode === "move" && "Verify the destination first, then clear the source. Pause app writes before moving."}
            {mode === "update" && "Update only matching IDs already at the destination. Missing source IDs are skipped."}
            {mode === "delete" && "Permanently delete the selected data from the source database. No destination is needed."}
          </p>

          {mode !== "delete" ? (
            <div className="mt-5 border-t border-color_3 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-color_5">4. Destination database(s)</p>
              <div className="flex flex-wrap gap-2">
                {inventory.map((item) => {
                  const checked = targets.includes(item.key);
                  const disabled = loading || busy || !item.connected || item.key === source || (!checked && targets.length >= 2);
                  return (
                    <label key={item.key} className={"inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition " + (checked ? "border-color_6 bg-color_6/10 text-color_4" : "border-color_3 text-color_5") + (disabled ? " cursor-not-allowed opacity-45" : " hover:border-color_6")}>
                      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => toggleTarget(item.key, event.target.checked)} />
                      <span>{item.name}</span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-color_5">{loading ? "Checking database connections…" : "Select up to two connected targets."}</p>
            </div>
          ) : (
            <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-700 dark:text-red-300">
              Delete works on the selected source database only. Choose Full database or One mini-app carefully.
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-color_3 pt-4">
            {mode !== "delete" ? (
              <label className={"inline-flex items-start gap-2 text-xs text-color_5 " + (targets.length !== 1 ? "opacity-50" : "")}>
                <input type="checkbox" checked={switchActive} onChange={(event) => setSwitchActive(event.target.checked)} disabled={targets.length !== 1 || busy} className="mt-0.5"/>
                Also make the target the active MainApp database
              </label>
            ) : <span className="text-xs text-color_5">No automatic database switch.</span>}
            <ActionButton type="button" onClick={activateTransfer} disabled={!canRun} isLoading={busy} loadingText="Working…"
              icon={<ArrowRight size={16}/>} className="rounded-lg bg-color_6 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
              {mode === "delete" ? "Delete data" : mode === "update" ? "Update data" : mode === "move" ? "Move data" : "Copy data"}
            </ActionButton>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-color_5">All operations require Super Admin access. Move and Delete ask for confirmation. Move verifies the target before clearing the source.</p>
        </section>

        {error && <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-red-500/40 p-4 text-sm text-red-600"><CircleAlert size={18} className="mt-0.5 shrink-0"/><span>{error}</span></div>}

        {result && <section className="mt-5 rounded-xl border border-color_3 p-5">
          <div className="flex items-center gap-2"><CheckCircle2 size={18} className={result.ok ? "text-emerald-600" : "text-amber-600"}/><h2 className="text-lg font-semibold">{result.ok ? "Operation complete" : "Operation stopped"}</h2></div>
          <p className="mt-1 text-xs text-color_5">{result.ok ? (result.mode === "delete" ? "Selected source records were deleted and verified." : result.mode === "move" ? "Targets were verified and source cleanup completed." : result.mode === "update" ? "Matching destination records were updated; source-only records were skipped." : "Source records were copied. Matching IDs were overwritten; destination-only records remain.") : (result.mode === "delete" ? "Delete may have completed for earlier collections before stopping. Check every collection status before retrying." : result.mode === "move" ? "A failed Move may have started source cleanup after target verification. Check every collection status before retrying." : "The source remains intact, but the destination may contain partial changes. Check every collection status before retrying.")}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="border-b border-color_3 text-color_5"><tr><th className="py-2 pr-3">Collection</th><th className="py-2 pr-3">Records</th><th className="py-2 pr-3">Status</th><th className="py-2">Targets</th></tr></thead>
              <tbody>{result.results.map((item) => <tr key={item.collection} className="border-b border-color_3 last:border-0">
                <td className="py-3 pr-3 font-medium">{item.collection}</td>
                <td className="py-3 pr-3">{formatCount(item.transferredCount)}</td>
                <td className="py-3 pr-3 capitalize">{item.status}</td>
                <td className="py-3">{Object.entries(item.targetCounts).map(([key, count]) => LABELS[key as DatabaseKey] + ": " + formatCount(count)).join(" · ") || "—"}{item.message && <span className="mt-1 block text-[10px] text-amber-600">{item.message}</span>}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>}
      </div>
    </main>
  );
}
