"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Archive, Bookmark, Folder, Heart, Home, Inbox, Library, Plus, Search, StickyNote, Trash2 } from "lucide-react";
import { createCollection, deleteCollection, setResourceCollection } from "../../features/collections/collections.actions";
import { deleteResourcePermanently, setResourceStatus, toggleResourceFavorite } from "../../features/resources/resources.actions";
import type { ResourceCollectionRecord, ResourceRecord, ResourceStatus } from "../../shared/types/resource.types";
import { ResourceHubQuickAdd } from "../../features/resources/components/ResourceHubQuickAdd";
import { OverviewView } from "../dashboard/OverviewView";
import { InboxView } from "../inbox/InboxView";
import { LibraryView } from "../library/LibraryView";
import { CollectionsView } from "../collections/CollectionsView";
import { NotesView } from "../notes/NotesView";
import { FavoritesView } from "../favorites/FavoritesView";
import { TrashView } from "../trash/TrashView";

type ViewName = "overview" | "inbox" | "library" | "collections" | "notes" | "favorites" | "trash";
type Props = { activeView: ViewName; initialResources: ResourceRecord[]; initialCollections: ResourceCollectionRecord[]; userName: string };

const NAV = [
  { id: "overview", label: "Overview", href: "/resource_hub", icon: Home },
  { id: "inbox", label: "Inbox", href: "/resource_hub/inbox", icon: Inbox },
  { id: "library", label: "My Library", href: "/resource_hub/library", icon: Library },
  { id: "collections", label: "Collections", href: "/resource_hub/collections", icon: Folder },
  { id: "notes", label: "Notes", href: "/resource_hub/notes", icon: StickyNote },
  { id: "favorites", label: "Favorites", href: "/resource_hub/favorites", icon: Bookmark },
  { id: "trash", label: "Trash", href: "/resource_hub/trash", icon: Trash2 },
] as const;

// COMPONENT INSPECTOR: Keep this label tied to the complete Resource Hub shell.
export function ResourceHubShell({ activeView, initialResources, initialCollections, userName }: Props) {
  const [resources, setResources] = useState(initialResources);
  const [collections, setCollections] = useState(initialCollections);
  const [search, setSearch] = useState("");
  const [isQuickAddOpen, setQuickAddOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceRecord | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return resources.filter((item) => !query || [item.title, item.description, item.fileName || "", item.category, item.sourceUrl || "", item.body || "", ...item.tags].join(" ").toLowerCase().includes(query));
  }, [resources, search]);

  const viewResources = visible.filter((item) => {
    if (activeView === "inbox") return item.status === "inbox";
    if (activeView === "library") return item.status === "library";
    if (activeView === "notes") return item.kind === "note" && item.status !== "trash";
    if (activeView === "favorites") return item.isFavorite && item.status !== "trash";
    if (activeView === "trash") return item.status === "trash";
    if (activeView === "collections" && selectedCollectionId) return item.status !== "trash" && item.collectionIds.includes(selectedCollectionId);
    return item.status !== "trash";
  });

  const title = NAV.find((item) => item.id === activeView)?.label || "Resource Hub";
  const inboxCount = resources.filter((item) => item.status === "inbox").length;

  function replaceResource(updated: ResourceRecord) {
    setResources((current) => current.map((item) => item.id === updated.id ? updated : item));
  }

  async function runAction(action: () => Promise<void>, message: string) {
    setNotice("");
    try { await action(); setNotice(message); }
    catch (error) { setNotice(error instanceof Error ? error.message : "That action could not be completed."); }
  }

  function handleStatusChange(id: string, status: ResourceStatus) {
    return runAction(async () => replaceResource(await setResourceStatus(id, status)), status === "trash" ? "Moved to Trash." : status === "inbox" ? "Moved to Inbox." : "Moved to your Library.");
  }

  function handleFavorite(id: string) {
    return runAction(async () => replaceResource(await toggleResourceFavorite(id)), "Favorite updated.");
  }

  function handleDelete(id: string) {
    if (!window.confirm("Delete this item and its original file forever?")) return;
    return runAction(async () => { await deleteResourcePermanently(id); setResources((current) => current.filter((item) => item.id !== id)); }, "Item deleted forever.");
  }

  function handleAssignCollection(resourceId: string, collectionId: string, include: boolean) {
    return runAction(async () => replaceResource(await setResourceCollection(resourceId, collectionId, include)), include ? "Added to collection." : "Removed from collection.");
  }

  async function handleCreateCollection(name: string, description: string) {
    const saved = await createCollection({ name, description });
    setCollections((current) => [saved, ...current]);
    setNotice("Collection created.");
  }

  function handleDeleteCollection(id: string) {
    if (!window.confirm("Delete this collection? Your resources will stay safe.")) return;
    return runAction(async () => {
      await deleteCollection(id);
      setCollections((current) => current.filter((item) => item.id !== id));
      setResources((current) => current.map((item) => ({ ...item, collectionIds: item.collectionIds.filter((collectionId) => collectionId !== id) })));
      setSelectedCollectionId(null);
    }, "Collection deleted. Your resources are still safe.");
  }

  const listProps = {
    resources: viewResources,
    collections,
    onEdit: (resource: ResourceRecord) => { setEditingResource(resource); setQuickAddOpen(true); },
    onFavorite: handleFavorite,
    onStatusChange: handleStatusChange,
    onDelete: handleDelete,
    onAssignCollection: handleAssignCollection,
  };

  return <div data-component-id="RH-MAIN-WORKSPACE" data-inspector-name="Resource Hub Main Workspace" data-source="src/mini-apps/resource-hub/views/workspace/ResourceHubShell.tsx" className="min-h-screen bg-color_1 text-color_4 lg:flex">
    <aside className="hidden w-64 shrink-0 border-r border-color_3 bg-color_2/70 p-5 lg:flex lg:flex-col">
      <Link href="/resource_hub" className="flex items-center gap-3 rounded-xl p-2"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6 text-white"><Archive size={20} /></span><span><b className="block text-sm">Resource Hub</b><small className="text-color_5">Your personal library</small></span></Link>
      <p className="mb-2 mt-9 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-color_5">Workspace</p>
      <nav aria-label="Resource Hub navigation" className="space-y-1">{NAV.map((item) => { const Icon = item.icon; const active = item.id === activeView; return <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} className={"flex items-center justify-between rounded-xl px-3 py-2.5 text-sm " + (active ? "bg-color_6/15 font-semibold text-color_6" : "text-color_5 hover:bg-color_1 hover:text-color_4")}><span className="flex items-center gap-3"><Icon size={17} />{item.label}</span>{item.id === "inbox" && inboxCount > 0 && <span className="rounded-full bg-color_6 px-2 py-0.5 text-[10px] font-bold text-white">{inboxCount}</span>}</Link>; })}</nav>
      <div className="mt-auto rounded-2xl border border-color_3 bg-color_1 p-4"><p className="text-xs font-semibold">A calmer place for useful things.</p><p className="mt-1 text-xs leading-5 text-color_5">Save the original. Add a few details. Find it later.</p></div>
    </aside>
    <div className="min-w-0 flex-1">
      <header data-component-id="RH-WORKSPACE-HEADER" data-inspector-name="Resource Hub Workspace Header" data-source="src/mini-apps/resource-hub/views/workspace/ResourceHubShell.tsx" className="sticky top-0 z-20 border-b border-color_3 bg-color_1/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_6">Resource Hub / {title}</p><h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{activeView === "overview" ? "Everything worth keeping." : title}</h1><p className="mt-1 text-xs text-color_5">Welcome back, {userName || "there"}.</p></div><div className="flex w-full items-center gap-2 sm:w-auto"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-color_3 bg-color_2 px-3 py-2.5 sm:w-64 sm:flex-none"><Search size={16} className="shrink-0 text-color_5" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your library..." aria-label="Search resources" className="min-w-0 w-full bg-transparent text-sm outline-none" /></label><button type="button" onClick={() => { setEditingResource(null); setQuickAddOpen(true); }} className="shrink-0 rounded-xl bg-color_6 px-3 py-2.5 text-sm font-semibold text-white hover:opacity-90 sm:px-4"><Plus size={16} className="mr-1 inline" /> Add</button></div></div>
        <nav aria-label="Mobile Resource Hub navigation" className="mt-4 flex gap-1 overflow-x-auto pb-1 lg:hidden">{NAV.map((item) => <Link key={item.id} href={item.href} aria-current={item.id === activeView ? "page" : undefined} className={"shrink-0 rounded-lg px-3 py-2 text-xs font-semibold " + (item.id === activeView ? "bg-color_6/15 text-color_6" : "text-color_5 hover:bg-color_2")}>{item.label}</Link>)}</nav>
      </header>
      <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        {notice && <div role="status" aria-live="polite" className="mb-5 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-sm text-color_5">{notice}</div>}
        {activeView === "overview" && <OverviewView {...listProps} resources={resources} />}
        {activeView === "inbox" && <InboxView {...listProps} />}
        {activeView === "library" && <LibraryView {...listProps} />}
        {activeView === "notes" && <NotesView {...listProps} />}
        {activeView === "favorites" && <FavoritesView {...listProps} />}
        {activeView === "trash" && <TrashView {...listProps} />}
        {activeView === "collections" && <CollectionsView collections={collections} resources={resources} selectedCollectionId={selectedCollectionId} onSelect={setSelectedCollectionId} onCreate={handleCreateCollection} onDelete={handleDeleteCollection} onEdit={listProps.onEdit} onFavorite={handleFavorite} onStatusChange={handleStatusChange} onDeleteResource={handleDelete} onAssignCollection={handleAssignCollection} />}
      </main>
    </div>
    <ResourceHubQuickAdd isOpen={isQuickAddOpen} editingResource={editingResource} onClose={() => { setQuickAddOpen(false); setEditingResource(null); }} onCreated={(resource) => { setResources((current) => [resource, ...current]); setNotice("Saved to your Inbox."); }} onUpdated={(resource) => { replaceResource(resource); setNotice("Resource updated."); }} />
  </div>;
}
