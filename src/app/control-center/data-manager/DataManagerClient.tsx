"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Database, HardDrive, RefreshCw, Trash2, Upload, CheckCircle2, AlertCircle } from "lucide-react";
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

type Destination = "local-json" | "appwrite";
type Operation = "copy" | "move";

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
  const [destination, setDestination] = useState<Destination>("local-json");
  const [operation, setOperation] = useState<Operation>("copy");
  const [statuses, setStatuses] = useState<DatabaseStatus[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [snapshotOpen, setSnapshotOpen] = useState(false);

  const refreshSnapshot = useCallback(() => {
    try {
      const next = exportLocalStorageToJson();
      setSnapshot(next);
      const keys = [
        ...Object.values(next.miniApps).flatMap((group) => group.entries),
        ...next.shared,
        ...next.unassigned,
      ].map((entry) => entry.key);
      setSelectedKeys((current) => current.filter((key) => keys.includes(key)));
      setSelectedApps((current) => current.filter((id) =>
        id === "mainapp"
          ? next.shared.length + next.unassigned.length > 0
          : Boolean(next.miniApps[id]?.entries.length)
      ));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read browser storage.");
    }
  }, []);

  const refreshDatabases = useCallback(async () => {
    const supported = ["local-json", "appwrite", "mongodb", "firebase", "supabase"];
    setStatuses(DATABASE_PROVIDERS.map((provider) => ({
      id: provider.id,
      name: provider.name,
      state: supported.includes(provider.id) ? "checking" : "unsupported",
      detail: supported.includes(provider.id)
        ? "Checking connection"
        : provider.id === "localstorage" ? "This browser's storage" : "Connection check not available",
    })));

    await Promise.all(supported.map(async (id) => {
      try {
        const response = await fetch("/api/control-center/database-health?provider=" + encodeURIComponent(id), { cache: "no-store" });
        const result = await response.json();
        setStatuses((current) => current.map((item) => item.id === id
          ? {
              ...item,
              state: response.ok && result.ok ? "connected" : "offline",
              detail: response.ok && result.ok ? "Connected" : result.error || "Connection failed",
            }
          : item
        ));
      } catch {
        setStatuses((current) => current.map((item) => item.id === id
          ? { ...item, state: "offline", detail: "Could not check connection" }
          : item
        ));
      }
    }));
  }, []);

  useEffect(() => {
    refreshSnapshot();
    void refreshDatabases();
  }, [refreshSnapshot, refreshDatabases]);

  const selectedAppGroups = useMemo(() => {
    if (!snapshot) return [];
    return selectedApps.map((appId) => ({
      appId,
      entries: appId === "mainapp"
        ? [...snapshot.shared, ...snapshot.unassigned]
        : snapshot.miniApps[appId]?.entries ?? [],
    })).filter((group) => group.entries.length > 0);
  }, [snapshot, selectedApps]);

  const allEntries = useMemo(() => snapshot ? [
    ...Object.values(snapshot.miniApps).flatMap((group) => group.entries),
    ...snapshot.shared,
    ...snapshot.unassigned,
  ] : [], [snapshot]);

  const selectedEntryCount = selectedAppGroups.reduce((total, group) => total + group.entries.length, 0);
  const snapshotSize = formatBytes(allEntries.map((entry) => ({ key: entry.key, data: entry.data })));
  const destinationStatus = statuses.find((item) => item.id === destination);
  const canTransfer = destinationStatus?.state === "connected";

  function toggleApp(appId: string) {
    setSelectedApps((current) => current.includes(appId)
      ? current.filter((item) => item !== appId)
      : [...current, appId]
    );
  }

  function toggleKey(key: string) {
    setSelectedKeys((current) => current.includes(key)
      ? current.filter((item) => item !== key)
      : [...current, key]
    );
  }

  async function transferSelected() {
    if (selectedAppGroups.length === 0) {
      setError("Choose at least one data group first.");
      return;
    }
    if (!canTransfer) {
      setError("The selected destination is not connected. Choose a connected database.");
      return;
    }

    const destinationName = destination === "appwrite" ? "Appwrite" : "Local JSON";
    const actionName = operation === "move" ? "Move" : "Copy";
    const warning = operation === "move"
      ? " The browser copy is deleted only after every selected item is copied without duplicates."
      : " The browser copy will stay in place.";
    if (!window.confirm(actionName + " " + selectedEntryCount + " item(s) to " + destinationName + "?" + warning)) return;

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
        const partial = Array.isArray(result.transferred) && result.transferred.length > 0
          ? " Some items may already have been copied. Your browser data was not deleted."
          : "";
        throw new Error((result.error || "The copy failed.") + partial);
      }

      const transferResults = result.transferred as TransferResult[];
      const skipped = transferResults.reduce((total, item) => total + item.skipped, 0);
      const details = transferResults.map((item) =>
        item.count + " copied to " + item.collection + (item.skipped ? ", " + item.skipped + " already existed" : "")
      ).join("; ");

      if (operation === "move" && skipped > 0) {
        setMessage("Data copied, but the original browser data was kept because some destination items already existed. Check the destination before deleting anything. " + details);
      } else if (operation === "move") {
        const movedKeys = selectedAppGroups.flatMap((group) => group.entries.map((entry) => entry.key));
        movedKeys.forEach((key) => window.localStorage.removeItem(key));
        setSelectedApps([]);
        setSelectedKeys([]);
        refreshSnapshot();
        setMessage("Move complete. " + movedKeys.length + " browser item(s) copied and then removed. " + details);
      } else {
        setMessage("Copy complete. " + result.totalTransferred + " item(s) copied. The browser data is unchanged. " + details);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The operation failed.");
    } finally {
      setBusy(false);
    }
  }

  function deleteSelected() {
    if (selectedKeys.length === 0) {
      setError("Choose the browser items you want to delete.");
      return;
    }
    if (!window.confirm("Delete " + selectedKeys.length + " selected item(s) from this browser? This does not delete anything from a server database.")) return;
    try {
      selectedKeys.forEach((key) => window.localStorage.removeItem(key));
      const count = selectedKeys.length;
      setSelectedKeys([]);
      refreshSnapshot();
      setMessage(count + " item(s) deleted from this browser.");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the selected items.");
    }
  }

  function toggleExpanded(id: string) {
    setExpanded((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]
    );
  }

  const statusLabel = (state: DatabaseStatus["state"]) => {
    if (state === "connected") return "Connected";
    if (state === "checking") return "Checking";
    if (state === "offline") return "Offline";
    return "Not checked";
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 text-color_4 sm:px-6">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="mb-4 inline-flex items-center gap-2 text-sm text-color_5 hover:text-color_4">
            <ArrowLeft size={16}/> Back to app
          </Link>
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">MainApp Admin</p>
          <h1 className="mt-1 text-3xl font-bold">Manage data</h1>
          <p className="mt-2 max-w-2xl text-sm text-color_5">
            Review data saved in this browser. Copy it to a server database, move it, or remove selected browser items.
          </p>
        </div>
        <button type="button" onClick={() => { refreshSnapshot(); void refreshDatabases(); }}
          className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-sm font-semibold hover:border-color_6">
          <RefreshCw size={15}/> Refresh
        </button>
      </header>

      {error && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>}
      {message && <div role="status" className="mb-5 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={17} className="mt-0.5 shrink-0"/>{message}</div>}

      <section className="relative mb-8 rounded-2xl border border-color_3 bg-color_1 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-color_2 p-3"><HardDrive size={21}/></div>
            <div>
              <h2 className="font-semibold">Browser storage</h2>
              <p className="text-sm text-color_5">LocalStorage on this device and browser</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={snapshotOpen}
              aria-label="Hold to inspect the LocalStorage snapshot"
              title="Press and hold to inspect LocalStorage"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                refreshSnapshot();
                setSnapshotOpen(true);
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                setSnapshotOpen(false);
              }}
              onPointerCancel={() => setSnapshotOpen(false)}
              onLostPointerCapture={() => setSnapshotOpen(false)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  refreshSnapshot();
                  setSnapshotOpen(true);
                }
              }}
              onKeyUp={(event) => {
                if (event.key === "Enter" || event.key === " ") setSnapshotOpen(false);
              }}
              onBlur={() => setSnapshotOpen(false)}
              className="rounded-lg border border-color_3 px-3 py-1.5 text-xs font-semibold hover:border-color_6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Hold to inspect
            </button>
            <p className="rounded-full bg-color_2 px-3 py-1.5 text-sm font-semibold">{snapshot?.totalKeys ?? 0} items found</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-color_2 p-3"><p className="text-xs text-color_5">Mini-apps</p><p className="mt-1 text-xl font-bold">{snapshot ? Object.keys(snapshot.miniApps).length : "—"}</p></div>
          <div className="rounded-xl bg-color_2 p-3"><p className="text-xs text-color_5">Shared</p><p className="mt-1 text-xl font-bold">{snapshot?.shared.length ?? "—"}</p></div>
          <div className="rounded-xl bg-color_2 p-3"><p className="text-xs text-color_5">Unassigned</p><p className="mt-1 text-xl font-bold">{snapshot?.unassigned.length ?? "—"}</p></div>
        </div>
        {snapshotOpen && (
          <div role="dialog" aria-label="Current LocalStorage snapshot" className="absolute right-5 top-16 z-30 w-[min(24rem,calc(100%-2.5rem))] rounded-xl border border-color_3 bg-color_1 p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold">Live LocalStorage snapshot</p>
                <p className="mt-1 text-xs text-color_5">{snapshot?.totalKeys ?? 0} keys · {snapshotSize}</p>
              </div>
              <span className="rounded-full bg-color_2 px-2 py-1 text-[10px] font-semibold">LIVE</span>
            </div>
            <div className="mt-3 max-h-64 space-y-3 overflow-y-auto border-t border-color_3 pt-3">
              {snapshot && Object.entries(snapshot.miniApps).map(([appId, group]) => (
                <div key={appId}>
                  <p className="text-xs font-semibold">{group.name} <span className="font-normal text-color_5">({group.entries.length})</span></p>
                  <div className="mt-1 space-y-1">
                    {group.entries.map((entry) => <p key={entry.key} className="break-all text-[11px] text-color_5">{entry.key}</p>)}
                  </div>
                </div>
              ))}
              {snapshot && snapshot.shared.length > 0 && (
                <div>
                  <p className="text-xs font-semibold">Shared ({snapshot.shared.length})</p>
                  {snapshot.shared.map((entry) => <p key={entry.key} className="mt-1 break-all text-[11px] text-color_5">{entry.key}</p>)}
                </div>
              )}
              {snapshot && snapshot.unassigned.length > 0 && (
                <div>
                  <p className="text-xs font-semibold">Unassigned ({snapshot.unassigned.length})</p>
                  {snapshot.unassigned.map((entry) => <p key={entry.key} className="mt-1 break-all text-[11px] text-color_5">{entry.key}</p>)}
                </div>
              )}
              {snapshot && snapshot.totalKeys === 0 && <p className="text-xs text-color_5">LocalStorage is empty.</p>}
            </div>
            <p className="mt-3 border-t border-color_3 pt-2 text-[10px] text-color_5">Release the button to close. Values are hidden to protect private data.</p>
          </div>
        )}
      </section>

      <section className="mb-8">
        <div className="mb-3">
          <h2 className="text-lg font-bold">Database connections</h2>
          <p className="mt-1 text-sm text-color_5">Only connected databases can receive copied data.</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {statuses.map((database) => (
            <div key={database.id} className="flex items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_1 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <Database size={16} className="shrink-0 text-color_5"/>
                <span className="truncate text-sm font-medium">{database.name}</span>
              </div>
              <span className={"shrink-0 text-xs font-medium " + (database.state === "connected" ? "text-emerald-600" : database.state === "offline" ? "text-red-500" : "text-color_5")}>
                {statusLabel(database.state)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-8 rounded-2xl border border-color_3 bg-color_1 p-5">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Step 1</p>
          <h2 className="mt-1 text-xl font-bold">Choose what to move</h2>
          <p className="mt-1 text-sm text-color_5">Select one or more groups. Each group contains data saved by a mini-app.</p>
        </div>

        <div className="space-y-2">
          {snapshot && Object.entries(snapshot.miniApps).map(([appId, group]) => (
            <label key={appId} className="flex cursor-pointer items-center gap-3 rounded-xl border border-color_3 bg-color_2 p-3 hover:border-color_6">
              <input type="checkbox" checked={selectedApps.includes(appId)} onChange={() => toggleApp(appId)} className="h-4 w-4 accent-current"/>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{group.name}</span>
                <span className="mt-0.5 block text-xs text-color_5">{group.entries.length} items · {formatBytes(group.entries)}</span>
              </span>
            </label>
          ))}
          {snapshot && snapshot.shared.length + snapshot.unassigned.length > 0 && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-color_3 bg-color_2 p-3 hover:border-color_6">
              <input type="checkbox" checked={selectedApps.includes("mainapp")} onChange={() => toggleApp("mainapp")} className="h-4 w-4 accent-current"/>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">Shared and unassigned data</span>
                <span className="mt-0.5 block text-xs text-color_5">{snapshot.shared.length + snapshot.unassigned.length} items · {formatBytes([...snapshot.shared, ...snapshot.unassigned])}</span>
              </span>
            </label>
          )}
          {snapshot && allEntries.length === 0 && <p className="rounded-xl bg-color_2 p-4 text-sm text-color_5">No browser storage items were found.</p>}
        </div>

        <div className="mt-6 border-t border-color_3 pt-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Step 2</p>
          <h2 className="mt-1 text-xl font-bold">Choose where it goes</h2>
          <p className="mt-1 text-sm text-color_5">Select the server database that receives the data.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {([
              { id: "local-json", name: "Local JSON", description: "Save to the app's local server database" },
              { id: "appwrite", name: "Appwrite", description: "Save to your Appwrite database" },
            ] as const).map((item) => {
              const status = statuses.find((entry) => entry.id === item.id);
              const available = status?.state === "connected";
              return (
                <label key={item.id} className={"flex cursor-pointer items-start gap-3 rounded-xl border p-4 " + (destination === item.id ? "border-color_6 bg-color_6/5 ring-1 ring-color_6" : "border-color_3") + (!available ? " opacity-60" : "")}>
                  <input type="radio" name="data-destination" value={item.id} checked={destination === item.id} onChange={() => setDestination(item.id)} disabled={!available} className="mt-1 h-4 w-4 accent-current"/>
                  <span>
                    <span className="block text-sm font-semibold">{item.name}</span>
                    <span className="mt-1 block text-xs text-color_5">{available ? item.description : status?.state === "checking" ? "Checking connection…" : "Not connected"}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="mt-6 border-t border-color_3 pt-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Step 3</p>
          <h2 className="mt-1 text-xl font-bold">Choose an action</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className={"cursor-pointer rounded-xl border p-4 " + (operation === "copy" ? "border-color_6 bg-color_6/5 ring-1 ring-color_6" : "border-color_3")}>
              <span className="flex items-center gap-2 text-sm font-semibold"><input type="radio" name="data-operation" checked={operation === "copy"} onChange={() => setOperation("copy")} className="h-4 w-4 accent-current"/> Copy data</span>
              <span className="mt-2 block pl-6 text-xs text-color_5">Create a copy in the destination. Keep the browser data.</span>
            </label>
            <label className={"cursor-pointer rounded-xl border p-4 " + (operation === "move" ? "border-color_6 bg-color_6/5 ring-1 ring-color_6" : "border-color_3")}>
              <span className="flex items-center gap-2 text-sm font-semibold"><input type="radio" name="data-operation" checked={operation === "move"} onChange={() => setOperation("move")} className="h-4 w-4 accent-current"/> Move data</span>
              <span className="mt-2 block pl-6 text-xs text-color_5">Copy first. Then remove the browser data only if the copy succeeds with no duplicates.</span>
            </label>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-color_2 p-4">
          <div>
            <p className="text-sm font-semibold">{selectedEntryCount} item(s) selected</p>
            <p className="mt-1 text-xs text-color_5">From Browser LocalStorage → {destination === "appwrite" ? "Appwrite" : "Local JSON"}</p>
          </div>
          <button type="button" disabled={busy || selectedEntryCount === 0 || !canTransfer} onClick={() => void transferSelected()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-color_6 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
            <Upload size={16}/>{busy ? "Working…" : operation === "copy" ? "Copy selected data" : "Move selected data"}
          </button>
        </div>
        <p className="mt-3 text-xs text-color_5">Data is saved in a separate legacy collection for each mini-app. This does not merge it into the mini-app's live records.</p>
      </section>

      <section className="mb-8 rounded-2xl border border-color_3 bg-color_1 p-5">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Review and delete</p>
          <h2 className="mt-1 text-xl font-bold">Browser storage details</h2>
          <p className="mt-1 text-sm text-color_5">Open a group to inspect its keys and values. Select only the items you want to remove from this browser.</p>
        </div>

        {snapshot && Object.entries(snapshot.miniApps).map(([appId, group]) => (
          <div key={appId} className="mb-3 overflow-hidden rounded-xl border border-color_3">
            <button type="button" onClick={() => toggleExpanded(appId)} className="flex w-full items-center justify-between gap-3 bg-color_2 p-3 text-left">
              <span className="text-sm font-semibold">{group.name} <span className="ml-1 font-normal text-color_5">({group.entries.length})</span></span>
              <span className="text-xs text-color_5">{expanded.includes(appId) ? "Hide" : "View items"}</span>
            </button>
            {expanded.includes(appId) && <div className="divide-y divide-color_3">
              {group.entries.map((entry) => (
                <label key={entry.key} className="flex items-start gap-3 p-3">
                  <input type="checkbox" checked={selectedKeys.includes(entry.key)} onChange={() => toggleKey(entry.key)} className="mt-1 h-4 w-4 accent-current"/>
                  <span className="min-w-0 flex-1">
                    <span className="block break-all text-xs font-semibold">{entry.key}</span>
                    <span className="mt-1 block text-[11px] text-color_5">{entry.valueFormat} · {formatBytes(entry.data)}</span>
                    <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-color_2 p-2 text-[11px]">{JSON.stringify(entry.data, null, 2)}</pre>
                  </span>
                </label>
              ))}
            </div>}
          </div>
        ))}

        {snapshot && snapshot.shared.length > 0 && (
          <div className="mb-3 rounded-xl border border-color_3 p-3">
            <h3 className="text-sm font-semibold">Shared settings ({snapshot.shared.length})</h3>
            {snapshot.shared.map((entry) => (
              <label key={entry.key} className="mt-3 flex items-start gap-3">
                <input type="checkbox" checked={selectedKeys.includes(entry.key)} onChange={() => toggleKey(entry.key)} className="mt-1 h-4 w-4 accent-current"/>
                <span className="min-w-0 flex-1"><span className="block break-all text-xs font-semibold">{entry.key}</span><pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words bg-color_2 p-2 text-[11px]">{JSON.stringify(entry.data, null, 2)}</pre></span>
              </label>
            ))}
          </div>
        )}

        {snapshot && snapshot.unassigned.length > 0 && (
          <div className="mb-3 rounded-xl border border-amber-500/40 p-3">
            <h3 className="text-sm font-semibold">Unassigned items ({snapshot.unassigned.length})</h3>
            <p className="mt-1 text-xs text-color_5">These keys could not be linked to a mini-app.</p>
            {snapshot.unassigned.map((entry) => (
              <label key={entry.key} className="mt-3 flex items-start gap-3">
                <input type="checkbox" checked={selectedKeys.includes(entry.key)} onChange={() => toggleKey(entry.key)} className="mt-1 h-4 w-4 accent-current"/>
                <span className="min-w-0 flex-1"><span className="block break-all text-xs font-semibold">{entry.key}</span><pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words bg-color_2 p-2 text-[11px]">{JSON.stringify(entry.data, null, 2)}</pre></span>
              </label>
            ))}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-color_3 pt-4">
          <p className="text-sm text-color_5">{selectedKeys.length} browser item(s) selected for deletion</p>
          <button type="button" disabled={selectedKeys.length === 0} onClick={deleteSelected}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/50 px-3 py-2 text-sm font-semibold text-red-600 disabled:cursor-not-allowed disabled:opacity-40">
            <Trash2 size={15}/> Delete selected browser items
          </button>
        </div>
        <p className="mt-3 text-xs text-color_5">Delete only affects LocalStorage in this browser. It does not delete server database records.</p>
      </section>

      <aside className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
        <h2 className="text-sm font-semibold">Important</h2>
        <p className="mt-1 text-sm text-color_5">Check the destination before deleting old data. Login tokens and private settings may appear here; avoid copying them unless you know they are safe to move.</p>
      </aside>
      <div className="sr-only" aria-live="polite">{allEntries.length} browser storage items loaded.</div>
    </main>
  );
}
