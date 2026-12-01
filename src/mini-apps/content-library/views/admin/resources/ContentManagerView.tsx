"use client";

// =============================================================================
// CONTENT MANAGER (Create, edit, publish, and remove library resources)
// =============================================================================
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FilePlus2, Pencil, Search, Trash2 } from "lucide-react";
import type { LibraryResource, ResourceType } from "../../../features/content/content.types";
import { createResource, updateResource, deleteResource } from "../../../features/content/content.actions";

type CategoryOption = { id: string; name: string };

type EditorValues = {
  title: string;
  slug: string;
  description: string;
  body: string;
  type: ResourceType;
  url: string;
  thumbnail: string;
  categoryId: string;
  categoryName: string;
  tags: string;
  readTime: string;
  isPublished: boolean;
  isFeatured: boolean;
  authorName: string;
};

const emptyValues: EditorValues = {
  title: "", slug: "", description: "", body: "", type: "article",
  url: "", thumbnail: "", categoryId: "", categoryName: "",
  tags: "", readTime: "5", isPublished: false, isFeatured: false,
  authorName: "",
};

export function ContentManagerView({
  resources,
  categories,
  editingId,
}: {
  resources: LibraryResource[];
  categories: CategoryOption[];
  editingId?: string;
}) {
  const router = useRouter();
  const editing = resources.find((item) => item.id === editingId);
  const [values, setValues] = useState<EditorValues>(editing ? {
    title: editing.title,
    slug: editing.slug || "",
    description: editing.description || "",
    body: editing.body || "",
    type: editing.type,
    url: editing.url || "",
    thumbnail: editing.thumbnail || "",
    categoryId: editing.categoryId || "",
    categoryName: editing.categoryName || "",
    tags: editing.tags.join(", "),
    readTime: String(editing.readTime),
    isPublished: editing.isPublished,
    isFeatured: editing.isFeatured,
    authorName: editing.authorName || "",
  } : emptyValues);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Keep the resource list easy to scan as the library grows.
  const visibleResources = useMemo(() => resources.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  ), [resources, search]);

  // Update one form field while leaving the rest of the draft untouched.
  function change<K extends keyof EditorValues>(key: K, value: EditorValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  // Save a new resource or update the selected resource.
  async function saveResource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const category = categories.find((item) => item.id === values.categoryId);
    const payload = {
      ...values,
      categoryName: category?.name || (values.categoryId ? values.categoryName : ""),
      tags: values.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      readTime: Number(values.readTime),
    };
    try {
      if (editing) await updateResource(editing.id, payload);
      else await createResource(payload);
      setMessage(editing ? "Resource updated." : "Resource created.");
      if (!editing) setValues(emptyValues);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this resource.");
    } finally {
      setBusy(false);
    }
  }

  // Delete only after the editor confirms the action.
  async function removeResource(id: string) {
    if (!window.confirm("Delete this resource and its related notes, saves, and reviews?")) return;
    setBusy(true);
    try {
      await deleteResource(id);
      setMessage("Resource deleted.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete this resource.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-inspector-name="INDEX-ADMIN-CONTENT-MANAGER" data-component="ContentManagerView">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Studio / Resources</p><h1 className="mt-2 text-3xl font-semibold">{editing ? "Edit resource" : "Manage resources"}</h1><p className="mt-2 text-sm text-color_5">Write once. Make it easy for readers to find.</p></div>
        <Link href="/content_library/admin/content/new" className="inline-flex items-center gap-2 rounded-full bg-color_6 px-4 py-2.5 text-sm font-semibold text-white"><FilePlus2 size={16} /> New resource</Link>
      </div>
      <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
        <section className="rounded-2xl border border-color_3 bg-color_2 p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Your content</h2><span className="text-xs text-color_5">{resources.length} total</span></div>
          <label className="mt-4 flex items-center gap-3 rounded-xl border border-color_3 bg-color_1 px-3"><Search size={16} className="text-color_5" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search resources..." className="h-11 w-full bg-transparent text-sm outline-none" /></label>
          <div className="mt-3 divide-y divide-color_3">
            {visibleResources.map((resource) => (
              <div key={resource.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{resource.title}</p><p className="mt-1 text-xs text-color_5">{resource.type} · {resource.categoryName || "Uncategorized"}</p></div>
                <span className={resource.isPublished ? "text-[10px] font-semibold text-emerald-500" : "text-[10px] font-semibold text-amber-500"}>{resource.isPublished ? "LIVE" : "DRAFT"}</span>
                <Link href={"/content_library/admin/content/" + resource.id} aria-label={"Edit " + resource.title} className="rounded-lg border border-color_3 p-2 hover:bg-color_3"><Pencil size={14} /></Link>
                <button type="button" onClick={() => void removeResource(resource.id)} disabled={busy} aria-label={"Delete " + resource.title} className="rounded-lg border border-color_3 p-2 text-color_5 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"><Trash2 size={14} /></button>
              </div>
            ))}
            {!visibleResources.length && <p className="py-10 text-center text-sm text-color_5">No resources match that search.</p>}
          </div>
        </section>
        <section className="rounded-2xl border border-color_3 bg-color_2 p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{editing ? "Edit details" : "Create a resource"}</h2>{editing && <Link href="/content_library/admin/content" className="text-xs font-semibold text-color_6">New instead</Link>}</div>
          <form onSubmit={(event) => void saveResource(event)} className="mt-4 space-y-3">
            <label className="block text-xs font-semibold text-color_5">Title<input required minLength={3} value={values.title} onChange={(event) => change("title", event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none focus:border-color_6" /></label>
            <label className="block text-xs font-semibold text-color_5">Short description<textarea value={values.description} onChange={(event) => change("description", event.target.value)} rows={2} maxLength={500} className="mt-1 w-full rounded-xl border border-color_3 bg-color_1 p-3 text-sm text-color_4 outline-none focus:border-color_6" /></label>
            <label className="block text-xs font-semibold text-color_5">Full content<textarea value={values.body} onChange={(event) => change("body", event.target.value)} rows={5} maxLength={20000} className="mt-1 w-full rounded-xl border border-color_3 bg-color_1 p-3 text-sm text-color_4 outline-none focus:border-color_6" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-color_5">Type<select value={values.type} onChange={(event) => change("type", event.target.value as ResourceType)} className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4"><option value="article">Article</option><option value="link">Link</option><option value="video">Video</option><option value="podcast">Podcast</option><option value="document">Document</option><option value="note">Note</option><option value="file">File</option></select></label>
              <label className="block text-xs font-semibold text-color_5">Category<select value={values.categoryId} onChange={(event) => change("categoryId", event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4"><option value="">Uncategorized</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            </div>
            <label className="block text-xs font-semibold text-color_5">Original URL<input type="url" value={values.url} onChange={(event) => change("url", event.target.value)} placeholder="https://" className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none" /></label>
            <label className="block text-xs font-semibold text-color_5">Cover image URL<input type="url" value={values.thumbnail} onChange={(event) => change("thumbnail", event.target.value)} placeholder="https://" className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-color_5">Tags, separated by commas<input value={values.tags} onChange={(event) => change("tags", event.target.value)} placeholder="design, research, tools" className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none" /></label>
              <label className="block text-xs font-semibold text-color_5">Read time (minutes)<input type="number" min="1" max="240" value={values.readTime} onChange={(event) => change("readTime", event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none" /></label>
            </div>
            <label className="block text-xs font-semibold text-color_5">Author name<input value={values.authorName} onChange={(event) => change("authorName", event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none" /></label>
            <div className="flex flex-wrap gap-4 border-t border-color_3 pt-3">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.isPublished} onChange={(event) => change("isPublished", event.target.checked)} /> Publish now</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.isFeatured} onChange={(event) => change("isFeatured", event.target.checked)} /> Feature on home</label>
            </div>
            {message && <p role="status" className="rounded-xl border border-color_3 bg-color_1 p-3 text-sm text-color_5">{message}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-color_6 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : editing ? "Save changes" : "Create resource"}</button>
          </form>
        </section>
      </div>
    </div>
  );
}
