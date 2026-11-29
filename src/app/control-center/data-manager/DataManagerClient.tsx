"use client";

import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Database, HardDrive, RefreshCw, Trash2, Upload, GripVertical } from "lucide-react";
import { exportLocalStorageToJson, type LocalStorageJsonExport } from "@/MainApp/utils/local-storage-export";
import { DATABASE_PROVIDERS } from "@/shared/control-center/provider_registry";

type DatabaseStatus = {
  id: string;
  name: string;
  state: "checking" | "connected" | "offline" | "unsupported";
  detail: string;
};

type TransferResult = {
  appId: string;
  collection: string;
  count: number;
  skipped: number;
};

function formatBytes(value: unknown): string {
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(value)).length;
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  } catch {
    return "Unknown size";
  }
}

export default function DataManagerClient() {
  const [snapshot, setSnapshot] = useState<LocalStorageJsonExport | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [selectedApps, setSelectedApps] = useState<string[]>([]);
  const [destination, setDestination] = useState<"local-json" | "appwrite">("local-json");
  const [workspaceSource, setWorkspaceSource] = useState<string>("");
  const [operation, setOperation] = useState<"copy" | "move" | "delete">("copy");
  const [statuses, setStatuses] = useState<DatabaseStatus[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);

  const refreshSnapshot = useCallback(() => {
    try {
      const next = exportLocalStorageToJson();
      setSnapshot(next);
      setSelectedKeys((current) => current.filter((key) =>
        [...Object.values(next.miniApps).flatMap((group) => group.entries), ...next.shared, ...next.unassigned]
          .some((entry) => entry.key === key)
      ));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read browser LocalStorage.");
    }
  }, []);

  const refreshDatabases = useCallback(async () => {
    const supported = ["local-json", "appwrite", "mongodb", "firebase", "supabase"];
    const next: DatabaseStatus[] = DATABASE_PROVIDERS.map((provider) => ({
      id: provider.id,
      name: provider.name,
      state: supported.includes(provider.id) ? "checking" : "unsupported",
      detail: supported.includes(provider.id) ? "Checking server connection…" : provider.id === "localstorage" ? "Browser storage source" : "Not available for server-side checks.",
    }));
    setStatuses(next);

    await Promise.all(supported.map(async (id) => {
      try {
        const response = await fetch("/api/control-center/database-health?provider=" + encodeURIComponent(id), { cache: "no-store" });
        const result = await response.json();
        setStatuses((current) => current.map((item) => item.id === id
          ? { ...item, state: response.ok && result.ok ? "connected" : "offline", detail: response.ok && result.ok ? "Server database is reachable" : result.error || "Connection failed" }
          : item
        ));
      } catch {
        setStatuses((current) => current.map((item) => item.id === id
          ? { ...item, state: "offline", detail: "Could not check this database" }
          : item
        ));
      }
    }));
  }, []);

  useEffect(() => {
    refreshSnapshot();
    void refreshDatabases();
  }, [refreshSnapshot, refreshDatabases]);

  const allEntries = useMemo(() => snapshot ? [
    ...Object.values(snapshot.miniApps).flatMap((group) => group.entries),
    ...snapshot.shared,
    ...snapshot.unassigned,
  ] : [], [snapshot]);

  const selectedAppGroups = useMemo(() => {
    if (!snapshot) return [];
    return selectedApps.map((appId) => ({
      appId,
      entries: appId === "mainapp" ? [...snapshot.shared, ...snapshot.unassigned] : snapshot.miniApps[appId]?.entries ?? [],
    })).filter((group) => group.entries.length > 0);
  }, [snapshot, selectedApps]);

  function toggleKey(key: string) {
    setSelectedKeys((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);
  }

  function toggleApp(appId: string) {
    setSelectedApps((current) => current.includes(appId) ? current.filter((item) => item !== appId) : [...current, appId]);
  }

  function handleDatabaseDragStart(event: DragEvent<HTMLDivElement>, databaseId: string) {
    event.dataTransfer.setData("text/database-id", databaseId);
    event.dataTransfer.effectAllowed = "copy";
  }

  function handleWorkspaceDrop(event: DragEvent<HTMLDivElement>, slot: "source" | "destination") {
    event.preventDefault();
    const databaseId = event.dataTransfer.getData("text/database-id");
    if (!databaseId) return;

    if (slot === "source") {
      if (databaseId !== "localstorage") {
        setError("Only browser LocalStorage is available as a migration source right now.");
        return;
      }
      setWorkspaceSource(databaseId);
      setError("");
      return;
    }

    if (databaseId !== "local-json" && databaseId !== "appwrite") {
      setError("This database does not have a transfer adapter yet. Choose Local JSON or Appwrite as the destination.");
      return;
    }
    setDestination(databaseId);
    setError("");
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, target: "local-json" | "appwrite") {
    event.preventDefault();
    const appId = event.dataTransfer.getData("text/mini-app-id");
    if (!appId || (appId !== "mainapp" && !snapshot?.miniApps[appId]) || (appId === "mainapp" && !snapshot)) return;
    setDestination(target);
    setSelectedApps((current) => current.includes(appId) ? current : [...current, appId]);
    setMessage((appId === "mainapp" ? "Shared and unassigned data" : snapshot.miniApps[appId].name) + " is ready to transfer to " + (target === "appwrite" ? "Appwrite" : "Local JSON") + ".");
  }

  async function transferSelected() {
    if (operation === "delete") {
      deleteSelected();
      return;
    }
    if (workspaceSource !== "localstorage") {
      setError("Drag Browser LocalStorage into the Source box before starting.");
      return;
    }
    if (selectedAppGroups.length === 0) {
      setError("Select or drag at least one mini-app data group first.");
      return;
    }
    const count = selectedAppGroups.reduce((total, group) => total + group.entries.length, 0);
    if (!window.confirm((operation === "move" ? "Move " : "Copy ") + count + " LocalStorage item(s) to " + (destination === "appwrite" ? "Appwrite" : "Local JSON") + (operation === "move" ? "? Source keys will be deleted from this browser only after the copy succeeds." : "? The original browser data will stay untouched."))) return;

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/control-center/data-manager/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: destination, groups: selectedAppGroups }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        const partial = Array.isArray(result.transferred) && result.transferred.length
          ? " Some groups transferred before the error."
          : "";
        throw new Error((result.error || "Transfer failed.") + partial);
      }
      const details = (result.transferred as TransferResult[]).map((item) => item.appId + ": " + item.count + " copied, " + item.skipped + " already present → " + item.collection).join("; ");
      if (operation === "move" && (result.transferred as TransferResult[]).some((item) => item.skipped > 0)) {
        setMessage("Data copied, but source keys were kept because some destination records already existed. Review the destination before deleting the originals. " + details);
      } else if (operation === "move") {
        const movedKeys = selectedAppGroups.flatMap((group) => group.entries.map((entry) => entry.key));
        movedKeys.forEach((key) => window.localStorage.removeItem(key));
        setSelectedApps([]);
        setSelectedKeys([]);
        refreshSnapshot();
        setMessage("Move complete. " + result.totalTransferred + " item(s) copied and " + movedKeys.length + " source key(s) deleted from this browser. " + details);
      } else {
        setMessage("Copy complete. " + result.totalTransferred + " item(s) copied. " + details + " Original LocalStorage is unchanged.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Transfer failed.");
    } finally {
      setBusy(false);
    }
  }

  function deleteSelected() {
    if (selectedKeys.length === 0) {
      setError("Select the LocalStorage items you want to delete.");
      return;
    }
    if (!window.confirm("Permanently delete " + selectedKeys.length + " selected LocalStorage item(s) from this browser? This does not delete server database records.")) return;
    try {
      selectedKeys.forEach((key) => window.localStorage.removeItem(key));
      setMessage("Deleted " + selectedKeys.length + " selected LocalStorage item(s) from this browser.");
      setSelectedKeys([]);
      refreshSnapshot();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the selected items.");
    }
  }

  function toggleExpanded(id: string) {
    setExpanded((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  const statusColor = (state: DatabaseStatus["state"]) =>
    state === "connected" ? "bg-emerald-500" : state === "checking" ? "bg-amber-500" : "bg-zinc-400";

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8 text-color_4 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/" className="mb-3 inline-flex items-center gap-2 text-sm text-color_5 hover:text-color_4"><ArrowLeft size={16}/> Back to app</Link>
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">MainApp Admin</p>
          <h1 className="mt-1 text-3xl font-bold">Data Manager</h1>
          <p className="mt-2 max-w-2xl text-sm text-color_5">Inspect browser storage, choose a database, and move mini-app data without losing the original copy.</p>
        </div>
        <button type="button" onClick={() => { refreshSnapshot(); void refreshDatabases(); }} className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-sm font-semibold hover:border-color_6"><RefreshCw size={15}/> Refresh</button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p>}

      <section className="mb-8 rounded-2xl border border-color_3 bg-color_1 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-3">
          <HardDrive size={20}/>
          <div className="min-w-0 flex-1"><h2 className="font-semibold">Browser LocalStorage</h2><p className="text-xs text-color_5">Data saved by this app in the current browser only</p></div>
          <span className="rounded-full bg-color_2 px-3 py-1 text-xs font-semibold">{snapshot?.totalKeys ?? 0} keys</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl bg-color_2 p-3"><p className="text-xs text-color_5">Mini-app groups</p><p className="mt-1 text-xl font-bold">{snapshot ? Object.keys(snapshot.miniApps).length : "—"}</p></div>
          <div className="rounded-xl bg-color_2 p-3"><p className="text-xs text-color_5">Shared items</p><p className="mt-1 text-xl font-bold">{snapshot?.shared.length ?? "—"}</p></div>
          <div className="rounded-xl bg-color_2 p-3"><p className="text-xs text-color_5">Unassigned items</p><p className="mt-1 text-xl font-bold">{snapshot?.unassigned.length ?? "—"}</p></div>
        </div>
      </section>

      <section className="mb-8">
        <div className="mb-3"><h2 className="text-xl font-bold">Connected databases</h2><p className="mt-1 text-sm text-color_5">Drag a mini-app group onto a database card to choose its destination.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {statuses.map((database) => {
            const canReceive = database.id === "local-json" || database.id === "appwrite";
            return <div key={database.id} draggable onDragStart={(event) => handleDatabaseDragStart(event, database.id)} onDragOver={canReceive ? (event) => event.preventDefault() : undefined} onDrop={canReceive ? (event) => handleDrop(event, database.id as "local-json" | "appwrite") : undefined}
              onClick={canReceive ? () => setDestination(database.id as "local-json" | "appwrite") : undefined}
              className={"rounded-xl border p-4 " + (destination === database.id ? "border-color_6 bg-color_6/5 ring-1 ring-color_6" : "border-color_3 bg-color_1") + (canReceive ? " cursor-pointer" : "")}>
              <div className="flex items-center gap-2"><Database size={18}/><h3 className="font-semibold">{database.name}</h3><span className={"ml-auto h-2.5 w-2.5 rounded-full " + statusColor(database.state)} /></div>
              <p className="mt-2 text-xs text-color_5">{database.detail}</p>
              <p className="mt-3 text-xs font-semibold">{database.state === "connected" ? (canReceive ? "Online · can receive data" : "Online · transfer adapter not enabled") : database.state === "checking" ? "Checking…" : database.state === "unsupported" ? "Source only / not a server database" : "Offline"}</p>
              {canReceive && <p className="mt-2 text-xs text-color_6">{destination === database.id ? "Selected destination" : "Drop mini-app data here"}</p>}
            </div>;
          })}
        </div>
      </section>

      <section className="mb-8 rounded-2xl border-2 border-dashed border-color_3 bg-color_1 p-4 sm:p-5">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Workspace</p>
          <h2 className="mt-1 text-xl font-bold">Build a database action</h2>
          <p className="mt-1 text-sm text-color_5">Drag database cards from above into the empty slots. Then choose what to do with the selected data.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleWorkspaceDrop(event, "source")} className="min-h-28 rounded-xl border-2 border-dashed border-color_3 bg-color_2 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-color_5">Source database</p>
            {workspaceSource === "localstorage" ? <div className="mt-3 flex items-center gap-2"><HardDrive size={18}/><span className="font-semibold">Browser LocalStorage</span><button type="button" onClick={() => setWorkspaceSource("")} className="ml-auto text-xs underline">Remove</button></div> : <p className="mt-3 text-sm text-color_5">Drop a source database here</p>}
          </div>
          <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleWorkspaceDrop(event, "destination")} className="min-h-28 rounded-xl border-2 border-dashed border-color_3 bg-color_2 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-color_5">Destination database</p>
            <div className="mt-3 flex items-center gap-2"><Database size={18}/><span className="font-semibold">{destination === "appwrite" ? "Appwrite" : "Local JSON"}</span><span className="ml-auto text-xs text-color_5">Drop another database to change</span></div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="min-w-48 flex-1 text-sm font-medium">Action
            <select value={operation} onChange={(event) => setOperation(event.target.value as "copy" | "move" | "delete")} className="mt-1 block w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2">
              <option value="copy">Copy data (keep source)</option>
              <option value="move">Transfer data (copy, then delete source)</option>
              <option value="delete">Delete selected LocalStorage keys</option>
            </select>
          </label>
          <p className="max-w-xl text-xs text-color_5">{operation === "copy" ? "Copy keeps the original LocalStorage keys." : operation === "move" ? "Move copies to the destination first. It deletes source keys only after the copy succeeds." : "Delete removes only keys selected in the LocalStorage preview. It does not delete server database records."}</p>
        </div>
      </section>

      <section className="mb-8 rounded-2xl border border-color_3 bg-color_1 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-xl font-bold">Move mini-app data</h2><p className="mt-1 text-sm text-color_5">Choose groups, or drag them onto a database above.</p></div>
          <span className="text-xs text-color_5">{selectedApps.length} group(s) selected</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {snapshot && Object.entries(snapshot.miniApps).map(([appId, group]) => (
            <div key={appId} draggable onDragStart={(event) => event.dataTransfer.setData("text/mini-app-id", appId)} className="rounded-xl border border-color_3 bg-color_2 p-3">
              <div className="flex items-start gap-3">
                <GripVertical size={18} className="mt-1 shrink-0 cursor-grab text-color_5"/>
                <input type="checkbox" checked={selectedApps.includes(appId)} onChange={() => toggleApp(appId)} aria-label={"Select " + group.name} className="mt-1 h-4 w-4 accent-current"/>
                <div className="min-w-0 flex-1"><h3 className="font-semibold">{group.name}</h3><p className="mt-1 text-xs text-color_5">{group.entries.length} item(s) · {formatBytes(group.entries)}</p><p className="mt-1 text-[11px] text-color_5">Target collection: {group.tablePrefix}legacy_storage</p></div>
              </div>
            </div>
          ))}
          {snapshot && (snapshot.shared.length + snapshot.unassigned.length > 0) && <div draggable onDragStart={(event) => event.dataTransfer.setData("text/mini-app-id", "mainapp")} className="rounded-xl border border-amber-500/40 bg-color_2 p-3">
            <div className="flex items-start gap-3"><GripVertical size={18} className="mt-1 shrink-0 cursor-grab text-color_5"/><input type="checkbox" checked={selectedApps.includes("mainapp")} onChange={() => toggleApp("mainapp")} aria-label="Select shared and unassigned data" className="mt-1 h-4 w-4 accent-current"/><div className="min-w-0 flex-1"><h3 className="font-semibold">Shared &amp; unassigned data</h3><p className="mt-1 text-xs text-color_5">{snapshot.shared.length + snapshot.unassigned.length} item(s) · {formatBytes([...snapshot.shared, ...snapshot.unassigned])}</p><p className="mt-1 text-[11px] text-color_5">Target collection: mainapp_legacy_storage</p></div></div>
          </div>}
          {snapshot && Object.keys(snapshot.miniApps).length === 0 && snapshot.shared.length + snapshot.unassigned.length === 0 && <p className="rounded-xl bg-color_2 p-4 text-sm text-color_5">No LocalStorage data keys were found.</p>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium" htmlFor="data-target">Destination</label>
          <select id="data-target" value={destination} onChange={(event) => setDestination(event.target.value as "local-json" | "appwrite")} className="rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm">
            <option value="local-json">Local JSON</option><option value="appwrite">Appwrite</option>
          </select>
          <button type="button" disabled={busy || (operation === "delete" ? selectedKeys.length === 0 : selectedApps.length === 0 || workspaceSource !== "localstorage")} onClick={() => void transferSelected()} className="inline-flex items-center gap-2 rounded-lg bg-color_6 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Upload size={15}/>{busy ? "Working…" : operation === "copy" ? "Copy selected data" : operation === "move" ? "Transfer selected data" : "Delete selected data"}</button>
        </div>
        <p className="mt-3 text-xs text-color_5">Transfers copy data into a mini-app-specific legacy collection. They do not overwrite existing app records or delete the source.</p>
      </section>

      <section className="mb-8 rounded-2xl border border-color_3 bg-color_1 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-xl font-bold">LocalStorage data preview</h2><p className="mt-1 text-sm text-color_5">Inspect the actual keys and values found in this browser.</p></div>
          <span className="text-xs text-color_5">{selectedKeys.length} selected for deletion</span>
        </div>
        {snapshot && Object.entries(snapshot.miniApps).map(([appId, group]) => (
          <div key={appId} className="mb-3 overflow-hidden rounded-xl border border-color_3">
            <button type="button" onClick={() => toggleExpanded(appId)} className="flex w-full items-center justify-between gap-3 bg-color_2 p-3 text-left"><span className="font-semibold">{group.name} <span className="ml-1 text-xs font-normal text-color_5">({group.entries.length})</span></span><span className="text-xs text-color_5">{expanded.includes(appId) ? "Hide data" : "Show data"}</span></button>
            {expanded.includes(appId) && <div className="divide-y divide-color_3">{group.entries.map((entry) => <div key={entry.key} className="p-3"><div className="flex items-start gap-2"><input type="checkbox" checked={selectedKeys.includes(entry.key)} onChange={() => toggleKey(entry.key)} aria-label={"Select " + entry.key} className="mt-1 h-4 w-4 accent-current"/><div className="min-w-0 flex-1"><p className="break-all text-xs font-semibold">{entry.key}</p><p className="mt-1 text-[11px] text-color_5">{entry.valueFormat} · {formatBytes(entry.data)}</p><pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-color_2 p-2 text-[11px]">{JSON.stringify(entry.data, null, 2)}</pre></div></div></div>)}</div>}
          </div>
        ))}
        {snapshot && snapshot.shared.length > 0 && <div className="mb-3 rounded-xl border border-color_3 p-3"><h3 className="font-semibold">Shared settings ({snapshot.shared.length})</h3>{snapshot.shared.map((entry) => <div key={entry.key} className="mt-2 flex items-start gap-2"><input type="checkbox" checked={selectedKeys.includes(entry.key)} onChange={() => toggleKey(entry.key)} aria-label={"Select " + entry.key}/><div className="min-w-0 flex-1"><p className="break-all text-xs font-semibold">{entry.key}</p><pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words bg-color_2 p-2 text-[11px]">{JSON.stringify(entry.data, null, 2)}</pre></div></div>)}</div>}
        {snapshot && snapshot.unassigned.length > 0 && <div className="mb-3 rounded-xl border border-amber-500/40 p-3"><h3 className="font-semibold">Unassigned data ({snapshot.unassigned.length})</h3><p className="mt-1 text-xs text-color_5">These keys do not clearly identify a mini-app. Review them before moving or deleting.</p>{snapshot.unassigned.map((entry) => <div key={entry.key} className="mt-2 flex items-start gap-2"><input type="checkbox" checked={selectedKeys.includes(entry.key)} onChange={() => toggleKey(entry.key)} aria-label={"Select " + entry.key}/><div className="min-w-0 flex-1"><p className="break-all text-xs font-semibold">{entry.key}</p><pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words bg-color_2 p-2 text-[11px]">{JSON.stringify(entry.data, null, 2)}</pre></div></div>)}</div>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-color_5">Select keys to remove them from this browser. Server database records are not affected.</p><button type="button" disabled={selectedKeys.length === 0} onClick={deleteSelected} className="inline-flex items-center gap-2 rounded-lg border border-red-500/50 px-3 py-2 text-sm font-semibold text-red-600 disabled:opacity-40"><Trash2 size={15}/>Delete selected LocalStorage</button></div>
      </section>

      <section className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
        <h2 className="font-semibold">Before you delete anything</h2>
        <p className="mt-1 text-sm text-color_5">Transfer first, then check the destination database. This page keeps the source data until you choose to delete selected browser keys. Login tokens and private settings may appear in the preview—do not transfer them unless you know they are safe to move.</p>
      </section>
      <div className="sr-only" aria-live="polite">{allEntries.length} storage entries loaded.</div>
    </main>
  );
}
