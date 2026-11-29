"use client";

import { useEffect, useMemo, useState, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowLeft, ArrowRight, CheckCircle2, CircleAlert, Database, HardDrive, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { ActionButton } from "@/MainApp/ui/ActionButton";
import {
  getDatabaseMigrationInventory,
  runDatabaseMigration,
  type DatabaseInventoryItem,
  type DatabaseKey,
  type MigrationMode,
  type MigrationResult,
} from "@/MainApp/shared/db-migration.actions";

const LABELS: Record<DatabaseKey, string> = {
  "local-json": "Local JSON",
  appwrite: "Appwrite Cloud",
  mongodb: "MongoDB Atlas",
};

function formatCount(value: number) {
  return new Intl.NumberFormat().format(value);
}

export default function DatabaseMigrationStudio() {
  const router = useRouter();
  const [inventory, setInventory] = useState<DatabaseInventoryItem[]>([]);
  const [source, setSource] = useState<DatabaseKey | null>(null);
  const [targets, setTargets] = useState<DatabaseKey[]>([]);
  const [mode, setMode] = useState<MigrationMode>("copy");
  const [switchActive, setSwitchActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<MigrationResult | null>(null);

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
  const canRun = Boolean(source && targets.length > 0 && sourceInfo?.connected && targetInfos.length === targets.length && targetInfos.every((item) => item.connected) && !busy);
  const totalRecords = sourceInfo?.recordCount ?? 0;
  const sourceCollections = sourceInfo?.collections ?? [];

  function chooseSource(key: DatabaseKey) {
    setSource(key);
    setTargets((current) => current.filter((item) => item !== key));
    setSwitchActive(false);
    setResult(null);
  }

  function chooseTarget(key: DatabaseKey) {
    if (key === source) return;
    setTargets((current) => current.includes(key) ? current : [...current, key]);
    if (targets.length >= 1 && !targets.includes(key)) setSwitchActive(false);
    setResult(null);
  }

  function handleDragStart(event: DragEvent<HTMLElement>, key: DatabaseKey) {
    event.dataTransfer.setData("application/x-usa-database", key);
    event.dataTransfer.effectAllowed = "move";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, zone: "source" | "target") {
    event.preventDefault();
    const key = event.dataTransfer.getData("application/x-usa-database") as DatabaseKey;
    if (!inventory.some((item) => item.key === key && item.connected)) return;
    if (zone === "source") chooseSource(key);
    else chooseTarget(key);
  }

  async function activateTransfer() {
    if (!source || targets.length === 0) return;
    if (mode === "move" && !window.confirm("Move these records? Pause writes to the source first. The source is cleared only after every target passes verification and the source records still match. Continue?")) return;
    setError("");
    setResult(null);
    setBusy(true);
    try {
      const response = await runDatabaseMigration({
        sourceKey: source,
        targetKeys: targets,
        mode,
        switchActive: switchActive && targets.length === 1,
      });
      setResult(response);
      if (!response.ok) setError(response.error || "Migration failed. The source was kept intact unless the result says cleanup started.");
      if (response.ok) { await refresh(); router.refresh(); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Migration failed.");
    } finally {
      setBusy(false);
    }
  }

  const targetSummary = useMemo(() => targets.map((key) => LABELS[key]).join(" + "), [targets]);

  function AdapterCard({ item }: { item: DatabaseInventoryItem }) {
    const selected = source === item.key || targets.includes(item.key);
    return (
      <button
        type="button"
        draggable={item.connected}
        onDragStart={(event) => handleDragStart(event, item.key)}
        onClick={() => item.connected && (source ? chooseTarget(item.key) : chooseSource(item.key))}
        disabled={!item.connected || busy}
        className={"w-full rounded-2xl border p-4 text-left transition " + (selected ? "border-color_6 ring-1 ring-color_6" : "border-color_3 hover:border-color_6") + (!item.connected ? " cursor-not-allowed opacity-60" : " cursor-grab active:cursor-grabbing")}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-color_3 text-color_6"><Database size={20}/></span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-color_4">{item.name}{selected && <span className="rounded-full bg-color_6/10 px-2 py-0.5 text-[10px] text-color_6">{source === item.key ? "Source" : "Target"}</span>}</span>
            <span className={"mt-1 inline-flex items-center gap-1.5 text-[11px] " + (item.connected ? "text-emerald-600" : "text-color_5")}>
              <span className={"h-1.5 w-1.5 rounded-full " + (item.connected ? "bg-emerald-500" : "bg-color_5")}/>{item.connected ? "Connected" : item.configured ? "Connection failed" : "Not configured"}
            </span>
            <span className="mt-2 block text-[11px] text-color_5">{item.detail}</span>
          </span>
        </div>
        <div className="mt-4 flex items-center gap-4 border-t border-color_3 pt-3 text-xs text-color_5">
          <span>{formatCount(item.collectionCount)} collections</span><span>{formatCount(item.recordCount)} records</span>
        </div>
        <span className="mt-3 block text-[10px] font-medium text-color_6">Drag to a zone or click to select</span>
      </button>
    );
  }

  function DropZone({ children, zone, className = "" }: { children: ReactNode; zone: "source" | "target"; className?: string }) {
    return (
      <div onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDrop={(event) => handleDrop(event, zone)}
        className={"min-h-48 rounded-2xl border-2 border-dashed border-color_3 p-4 transition hover:border-color_6 " + className}>
        {children}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-color_1 px-4 py-8 text-color_4 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-color_5 hover:text-color_4"><ArrowLeft size={16}/> MainApp dashboard</Link>
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-color_6">Level 1 · super_admin</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Database Migration Studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-color_5">Move records between your database adapters. Preserve record IDs, verify every target, then clear the source only when the transfer is safe.</p></div>
          <button type="button" onClick={() => void refresh()} disabled={loading || busy} className="inline-flex items-center gap-2 rounded-xl border border-color_3 px-3 py-2 text-sm font-semibold hover:border-color_6 disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""}/> Refresh status</button>
        </div>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Available database adapters</h2><p className="mt-1 text-xs text-color_5">Drag a connected adapter into the source or target zone.</p></div><span className="text-xs text-color_5">{inventory.filter((item) => item.connected).length} / 3 connected</span></div>
          <div className="grid gap-3 md:grid-cols-3">
            {inventory.map((item) => <AdapterCard key={item.key} item={item}/>)}
            {loading && inventory.length === 0 && <div className="col-span-full rounded-xl border border-color_3 p-8 text-center text-sm text-color_5">Checking database connections…</div>}
          </div>
        </section>

        <section className="mt-8 grid items-stretch gap-4 lg:grid-cols-[1fr_auto_1.3fr]">
          <div>
            <div className="mb-2"><h2 className="text-sm font-semibold">Source drop zone</h2><p className="mt-1 text-xs text-color_5">Choose exactly one source database.</p></div>
            <DropZone zone="source">
              {source ? <div className="rounded-xl border border-color_6 p-4"><div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm font-semibold"><HardDrive size={17}/>{LABELS[source]}</div><button type="button" onClick={() => {setSource(null);setResult(null);}} className="text-xs text-color_5 hover:text-color_4">Remove</button></div><p className="mt-2 text-xs text-color_5">{formatCount(sourceInfo?.collectionCount ?? 0)} collections · {formatCount(totalRecords)} records</p><div className="mt-3 max-h-44 space-y-1 overflow-y-auto">{sourceCollections.map((item) => <div key={item.name} className="flex justify-between gap-3 text-xs text-color_5"><span className="truncate">{item.name}</span><span>{formatCount(item.count)}</span></div>)}</div></div> : <div className="flex min-h-40 flex-col items-center justify-center text-center"><Database size={26} className="text-color_5"/><p className="mt-3 text-sm font-semibold">Drop one source here</p><p className="mt-1 text-xs text-color_5">Or click a connected database card.</p></div>}
            </DropZone>
          </div>
          <div className="hidden items-center justify-center pt-10 lg:flex"><ArrowRight size={28} className="text-color_6"/></div>
          <div>
            <div className="mb-2"><h2 className="text-sm font-semibold">Target tray</h2><p className="mt-1 text-xs text-color_5">Add one or more destination databases.</p></div>
            <DropZone zone="target">
              {targets.length ? <div className="space-y-2">{targets.map((key) => <div key={key} className="flex items-center justify-between gap-3 rounded-xl border border-color_3 p-3"><span className="flex items-center gap-2 text-sm font-semibold"><Database size={16} className="text-color_6"/>{LABELS[key]}</span><button type="button" onClick={() => {setTargets((current) => current.filter((item) => item !== key));setSwitchActive(false);setResult(null);}} className="text-xs text-color_5 hover:text-color_4">Remove</button></div>)}<p className="pt-2 text-xs text-color_5">Drop another connected database to create a second copy.</p></div> : <div className="flex min-h-40 flex-col items-center justify-center text-center"><ArrowDownToLine size={26} className="text-color_5"/><p className="mt-3 text-sm font-semibold">Drop target databases here</p><p className="mt-1 text-xs text-color_5">You can send the same source to multiple targets.</p></div>}
            </DropZone>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-color_3 p-5">
          <h2 className="text-sm font-semibold">Transfer settings</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className={"cursor-pointer rounded-xl border p-4 " + (mode === "copy" ? "border-color_6 bg-color_6/5" : "border-color_3")}><span className="flex items-center gap-2 text-sm font-semibold"><input type="radio" name="migration-mode" checked={mode === "copy"} onChange={() => setMode("copy")}/> Copy / Upsert</span><span className="mt-2 block pl-6 text-xs leading-5 text-color_5">Upsert source records into every target. Keep the source untouched; target-only records stay as they are.</span></label>
            <label className={"cursor-pointer rounded-xl border p-4 " + (mode === "move" ? "border-amber-500 bg-amber-500/5" : "border-color_3")}><span className="flex items-center gap-2 text-sm font-semibold"><input type="radio" name="migration-mode" checked={mode === "move"} onChange={() => setMode("move")}/> Move</span><span className="mt-2 block pl-6 text-xs leading-5 text-color_5">Copy and verify every target first. Pause app writes during Move. The source is rechecked before cleanup.</span></label>
          </div>
          <label className={"mt-4 flex items-start gap-3 rounded-xl border border-color_3 p-4 " + (targets.length !== 1 ? "opacity-50" : "")}><input type="checkbox" checked={switchActive} onChange={(event) => setSwitchActive(event.target.checked)} disabled={targets.length !== 1} className="mt-0.5"/><span><span className="block text-sm font-semibold">Also switch the active MainApp database to the target</span><span className="mt-1 block text-xs text-color_5">Available when exactly one target is selected. The provider changes only after verification succeeds.</span></span></label>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-color_3 pt-4">
            <div><p className="text-sm font-semibold">{source ? LABELS[source] : "No source selected"} <span className="px-1 text-color_5">→</span> {targetSummary || "No targets selected"}</p><p className="mt-1 text-xs text-color_5">{formatCount(totalRecords)} records across {formatCount(sourceInfo?.collectionCount ?? 0)} collections</p></div>
            <ActionButton type="button" onClick={activateTransfer} disabled={!canRun} isLoading={busy} loadingText="Transferring and verifying…" icon={<ArrowRight size={16}/>} className="rounded-xl bg-color_6 px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">Activate Transfer</ActionButton>
          </div>
          <p className="mt-3 text-xs text-color_5">Repeated transfers are safe: each target uses an upsert with the original record ID. If a target fails, the source stays intact.</p>
        </section>

        {error && <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-red-500/40 p-4 text-sm text-red-600"><CircleAlert size={18} className="mt-0.5 shrink-0"/><span>{error}</span></div>}
        {result && <section className="mt-6 rounded-2xl border border-color_3 p-5"><div className="flex items-center gap-2"><CheckCircle2 size={18} className={result.ok ? "text-emerald-600" : "text-amber-600"}/><h2 className="text-lg font-semibold">{result.ok ? "Transfer complete" : "Transfer stopped"}</h2></div><p className="mt-1 text-xs text-color_5">{result.ok ? (result.mode === "move" ? "Targets verified and source cleanup completed." : "Target verification passed; source records remain unchanged.") : (result.mode === "move" ? (result.results.some((item) => item.status === "cleared" || item.message?.includes("cleanup started")) ? "Targets were verified. Source cleanup completed or started; check each collection status below." : "Transfer stopped before source cleanup. Source records remain intact.") : "Source records remain unchanged.")}</p><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-xs"><thead className="border-b border-color_3 text-color_5"><tr><th className="py-2 pr-3">Collection</th><th className="py-2 pr-3">Records</th><th className="py-2 pr-3">Status</th><th className="py-2">Targets</th></tr></thead><tbody>{result.results.map((item) => <tr key={item.collection} className="border-b border-color_3 last:border-0"><td className="py-3 pr-3 font-medium">{item.collection}</td><td className="py-3 pr-3">{formatCount(item.transferredCount)}</td><td className="py-3 pr-3 capitalize">{item.status}</td><td className="py-3">{Object.entries(item.targetCounts).map(([key,count]) => LABELS[key as DatabaseKey]+": "+formatCount(count)).join(" · ") || "—"}{item.message && <span className="mt-1 block text-[10px] text-amber-600">{item.message}</span>}</td></tr>)}</tbody></table></div>{result.activeDatabase && <p className="mt-3 text-xs text-emerald-600">MainApp now uses {LABELS[result.activeDatabase]}.</p>}</section>}
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-color_3 p-4 text-xs leading-5 text-color_5"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-color_6"/><p><strong className="text-color_4">Safety checks:</strong> This tool transfers database collections only. It does not copy local-auth.json, session cookies, environment secrets, or browser LocalStorage. Record IDs are checked against each target adapter before the first write. Move requires exact target collection counts and IDs before source cleanup.</p></div>
      </div>
    </main>
  );
}
