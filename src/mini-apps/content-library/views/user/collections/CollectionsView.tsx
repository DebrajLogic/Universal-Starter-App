"use client";

// =============================================================================
// COLLECTIONS VIEW (Let readers build their own themed reading lists)
// =============================================================================
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FolderPlus, Layers3, Trash2, Pencil } from "lucide-react";
import { createCollection, deleteCollection, updateCollection } from "../../../features/collections/collection.actions";
import type { LibraryResource } from "../../../features/content/content.types";

type PersonalCollection = {
  id: string;
  name: string;
  description: string;
  contentIds: string[];
};

export function CollectionsView({
  collections,
  resources,
}: {
  collections: PersonalCollection[];
  resources: LibraryResource[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Create a fresh list without changing the saved resources themselves.
  async function addCollection() {
    setBusy(true);
    setMessage("");
    try {
      await createCollection({ name, description });
      setName("");
      setDescription("");
      setMessage("Your collection is ready.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create collection.");
    } finally {
      setBusy(false);
    }
  }

  // Add or remove a resource from the selected personal collection.
  async function toggleResource(collection: PersonalCollection, contentId: string) {
    const contentIds = collection.contentIds.includes(contentId)
      ? collection.contentIds.filter((id) => id !== contentId)
      : [...collection.contentIds, contentId];
    await updateCollection(collection.id, { contentIds });
    router.refresh();
  }

  // Rename a list without moving or removing the resources inside it.
  async function renameCollection(collection: PersonalCollection) {
    const nextName = window.prompt("Name this collection", collection.name);
    if (!nextName || nextName.trim().length < 2) return;
    await updateCollection(collection.id, { name: nextName.trim() });
    router.refresh();
  }

  // Delete only the list. The saved resources stay in My Library.
  async function removeCollection(id: string) {
    if (!window.confirm("Delete this collection? Your saved resources stay safe.")) return;
    await deleteCollection(id);
    router.refresh();
  }

  return (
    <div data-inspector-name="INDEX-MY-COLLECTIONS-VIEW" data-component="CollectionsView">
      <Link href="/content_library/my-library" className="text-sm font-semibold text-color_5 hover:text-color_4">← Back to my library</Link>
      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Your own shelves</p>
        <h1 className="mt-2 text-3xl font-semibold">Collections</h1>
        <p className="mt-2 text-sm text-color_5">Group resources by project, topic, or whatever makes sense to you.</p>
      </div>
      <section className="mt-7 rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex items-center gap-2"><FolderPlus size={18} className="text-color_6" /><h2 className="font-semibold">Create a collection</h2></div>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1.5fr_auto]">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Collection name" className="h-11 rounded-xl border border-color_3 bg-color_1 px-3 text-sm outline-none focus:border-color_6" />
          <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is this list for?" className="h-11 rounded-xl border border-color_3 bg-color_1 px-3 text-sm outline-none focus:border-color_6" />
          <button type="button" onClick={() => void addCollection()} disabled={busy || name.trim().length < 2} className="rounded-xl bg-color_6 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Create list</button>
        </div>
        {message && <p role="status" className="mt-3 text-sm text-color_5">{message}</p>}
      </section>
      <div className="mt-6 space-y-4">
        {collections.map((collection) => (
          <section key={collection.id} className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6/10 text-color_6"><Layers3 size={19} /></span>
                <div><h2 className="font-semibold">{collection.name}</h2><p className="mt-1 text-sm text-color_5">{collection.description || "A personal reading list."}</p><p className="mt-2 text-xs text-color_5">{collection.contentIds.length} resources</p></div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => void renameCollection(collection)} aria-label="Rename collection" className="rounded-lg p-2 text-color_5 hover:bg-color_3"><Pencil size={15} /></button>
                <button type="button" onClick={() => void removeCollection(collection.id)} aria-label="Delete collection" className="rounded-lg p-2 text-color_5 hover:bg-red-500/10 hover:text-red-500"><Trash2 size={16} /></button>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {resources.map((resource) => (
                <label key={resource.id} className="flex items-center gap-3 rounded-xl border border-color_3 px-3 py-2.5 text-sm">
                  <input type="checkbox" checked={collection.contentIds.includes(resource.id)} onChange={() => void toggleResource(collection, resource.id)} />
                  <span className="min-w-0 flex-1 truncate">{resource.title}</span>
                </label>
              ))}
              {!resources.length && <p className="text-xs text-color_5">Save resources first, then add them to this collection.</p>}
            </div>
          </section>
        ))}
        {!collections.length && <div className="rounded-2xl border border-dashed border-color_3 p-10 text-center text-sm text-color_5">Your first collection is one name away.</div>}
      </div>
    </div>
  );
}
