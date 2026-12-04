"use client";

import { useState, type FormEvent } from "react";
import { FolderPlus, Trash2 } from "lucide-react";
import type { ResourceCollectionRecord, ResourceRecord } from "../../shared/types/resource.types";
import { ResourceListView } from "../shared/ResourceListView";

type Props = {
  collections: ResourceCollectionRecord[];
  resources: ResourceRecord[];
  selectedCollectionId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: (name: string, description: string) => Promise<void>;
  onDelete: (id: string) => void;
  onEdit: (resource: ResourceRecord) => void;
  onFavorite: (id: string) => void;
  onStatusChange: (id: string, status: "inbox" | "library" | "trash") => void;
  onDeleteResource: (id: string) => void;
  onAssignCollection: (resourceId: string, collectionId: string, include: boolean) => void;
};

// COMPONENT INSPECTOR: Keep this label tied to the collection manager.
export function CollectionsView(props: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = props.collections.find((item) => item.id === props.selectedCollectionId);
  const selectedResources = selected ? props.resources.filter((item) => item.status !== "trash" && item.collectionIds.includes(selected.id)) : [];

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try { await props.onCreate(name, description); setName(""); setDescription(""); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "The collection could not be saved."); }
    finally { setSaving(false); }
  }

  return <section data-component-id="RH-COLLECTIONS-VIEW" data-inspector-name="Resource Hub Collections View" data-source="src/mini-apps/resource-hub/views/collections/CollectionsView.tsx" className="space-y-5">
    {selected ? <>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><button type="button" onClick={() => props.onSelect(null)} className="text-xs font-semibold text-color_6 hover:underline">← All collections</button><h2 className="mt-2 text-xl font-semibold">{selected.name}</h2><p className="mt-1 text-sm text-color_5">{selected.description || "Your saved resources in one place."}</p></div><button type="button" onClick={() => props.onDelete(selected.id)} className="rounded-lg border border-red-500/40 px-3 py-2 text-xs text-red-400"><Trash2 size={13} className="mr-1 inline" /> Delete collection</button></div>
      <ResourceListView title="Items in this collection" description="Add or remove items with the collection selector on each card." resources={selectedResources} collections={props.collections} emptyTitle="This collection is empty" emptyDescription="Add a resource to this collection from any resource card." onEdit={props.onEdit} onFavorite={props.onFavorite} onStatusChange={props.onStatusChange} onDelete={props.onDeleteResource} onAssignCollection={props.onAssignCollection} />
    </> : <>
      <div><h2 className="text-xl font-semibold">Collections</h2><p className="mt-1 text-sm text-color_5">Group resources by project, topic, or whatever makes sense to you.</p></div>
      <form onSubmit={handleCreate} className="grid gap-3 rounded-2xl border border-color_3 bg-color_2 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block space-y-1.5"><span className="text-xs font-semibold text-color_5">Collection name</span><input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Product ideas" className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm" /></label>
        <label className="block space-y-1.5"><span className="text-xs font-semibold text-color_5">Description</span><input maxLength={300} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What belongs here?" className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm" /></label>
        <button disabled={saving} type="submit" className="rounded-lg bg-color_6 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><FolderPlus size={15} className="mr-1 inline" /> Create</button>
        {error && <p role="alert" className="text-xs text-red-400 sm:col-span-3">{error}</p>}
      </form>
      {props.collections.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{props.collections.map((collection) => { const count = props.resources.filter((item) => item.status !== "trash" && item.collectionIds.includes(collection.id)).length; return <article key={collection.id} className="rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6/10 text-color_6"><FolderPlus size={18} /></div><h3 className="mt-4 font-semibold">{collection.name}</h3><p className="mt-1 min-h-10 text-sm text-color_5">{collection.description || "A place for related resources."}</p><div className="mt-4 flex items-center justify-between gap-3"><span className="text-xs text-color_5">{count} {count === 1 ? "item" : "items"}</span><button type="button" onClick={() => props.onSelect(collection.id)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Open collection</button></div></article>; })}</div> : <div className="rounded-2xl border border-dashed border-color_3 px-6 py-10 text-center"><p className="font-semibold">No collections yet</p><p className="mt-2 text-sm text-color_5">Create one above, then add resources from their cards.</p></div>}
    </>}
  </section>;
}
