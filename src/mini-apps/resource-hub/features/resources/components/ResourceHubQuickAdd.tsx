"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createResource, updateResource } from "../resources.actions";
import type { ResourceKind, ResourceRecord } from "../../../shared/types/resource.types";

type Props = {
  isOpen: boolean;
  editingResource: ResourceRecord | null;
  onClose: () => void;
  onCreated: (resource: ResourceRecord) => void;
  onUpdated: (resource: ResourceRecord) => void;
};

// COMPONENT INSPECTOR: Keep this label tied to the add and edit resource dialog.
export function ResourceHubQuickAdd({ isOpen, editingResource, onClose, onCreated, onUpdated }: Props) {
  const [kind, setKind] = useState<ResourceKind>("file");
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setKind(editingResource?.kind || "file");
    setTitle(editingResource?.title || "");
    setDescription(editingResource?.description || "");
    setSourceUrl(editingResource?.sourceUrl || "");
    setBody(editingResource?.body || "");
    setCategory(editingResource?.category || "");
    setTags(editingResource?.tags.join(", ") || "");
    setFile(null);
    setError("");
  }, [isOpen, editingResource]);

  if (!isOpen) return null;

  async function uploadFile(selectedFile: File) {
    const form = new FormData();
    form.append("scope", "resource_hub");
    form.append("file", selectedFile);
    const response = await fetch("/api/mainapp/files", { method: "POST", body: form });
    const result = await response.json() as { ok: boolean; error?: string; file?: { id: string; fileName: string; mimeType: string; sizeBytes: number } };
    if (!response.ok || !result.ok || !result.file) throw new Error(result.error || "The file could not be uploaded.");
    return result.file;
  }

  async function removeUploadedFile(fileId: string) {
    await fetch("/api/mainapp/files/" + fileId + "?scope=resource_hub", { method: "DELETE" }).catch(() => undefined);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setError("");
    const cleanTags = tags.split(",").map((tag) => tag.trim()).filter(Boolean);

    try {
      if (editingResource) {
        const updated = await updateResource(editingResource.id, {
          title, description, sourceUrl: kind === "link" ? sourceUrl : undefined,
          body: kind === "note" ? body : undefined, category, tags: cleanTags,
        });
        onUpdated(updated);
      } else {
        let fileDetails: { fileId?: string; fileName?: string; mimeType?: string; sizeBytes?: number } = {};
        if (kind === "file") {
          if (!file) throw new Error("Choose a file to upload.");
          if (file.size > 20 * 1024 * 1024) throw new Error("Files must be 20 MB or smaller.");
          const stored = await uploadFile(file);
          fileDetails = { fileId: stored.id, fileName: stored.fileName, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes };
        }

        try {
          const created = await createResource({
            kind, title, description, sourceUrl: kind === "link" ? sourceUrl : undefined,
            body: kind === "note" ? body : undefined, category, tags: cleanTags, ...fileDetails,
          });
          onCreated(created);
        } catch (saveError) {
          if (fileDetails.fileId) await removeUploadedFile(fileDetails.fileId);
          throw saveError;
        }
      }
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The resource could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  return <div data-component-id="RH-QUICK-ADD-DIALOG" data-inspector-name="Resource Hub Quick Add Dialog" data-source="src/mini-apps/resource-hub/features/resources/components/ResourceHubQuickAdd.tsx" className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="rh-dialog-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-color_3 bg-color_2 p-5 shadow-2xl sm:rounded-2xl sm:p-6">
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">{editingResource ? "Edit details" : "Quick capture"}</p><h2 id="rh-dialog-title" className="mt-1 text-xl font-bold">{editingResource ? "Update your resource" : "What are you saving?"}</h2><p className="mt-1 text-sm text-color_5">{editingResource ? "Change the details without replacing the original file." : "Drop in a file, save a link, or write a note."}</p></div><button type="button" onClick={onClose} disabled={isSaving} className="rounded-lg border border-color_3 px-3 py-2 text-sm text-color_5">Close</button></div>
      {!editingResource && <div className="mt-5 grid grid-cols-3 gap-2">{(["file","link","note"] as const).map((option) => <button key={option} type="button" onClick={() => setKind(option)} className={"rounded-xl border px-3 py-2.5 text-sm font-semibold capitalize " + (kind === option ? "border-color_6 bg-color_6/10 text-color_6" : "border-color_3 text-color_5")}>{option}</button>)}</div>}
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {kind === "file" && !editingResource && <label className="block rounded-xl border border-dashed border-color_3 bg-color_1/60 p-5 text-center"><span className="block text-sm font-semibold">{file ? file.name : "Choose a file"}</span><span className="mt-1 block text-xs text-color_5">Most file formats · Up to 20 MB</span><input type="file" className="mt-3 block w-full text-xs text-color_5 file:mr-3 file:rounded-lg file:border-0 file:bg-color_6 file:px-3 file:py-2 file:font-semibold file:text-white" onChange={(event) => { const selected = event.target.files?.[0] || null; setFile(selected); if (selected && !title) setTitle(selected.name.replace(/\.[^.]+$/, "")); }} /></label>}
        <label className="block space-y-1.5"><span className="text-sm font-medium">Title</span><input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give it a name" className="w-full rounded-xl border border-color_3 bg-color_1 px-3 py-3 text-sm outline-none focus:border-color_6" /></label>
        <label className="block space-y-1.5"><span className="text-sm font-medium">Description <span className="text-color_5">(optional)</span></span><textarea rows={2} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What should you remember about it?" className="w-full resize-y rounded-xl border border-color_3 bg-color_1 px-3 py-3 text-sm outline-none focus:border-color_6" /></label>
        {kind === "link" && <label className="block space-y-1.5"><span className="text-sm font-medium">Web address</span><input required type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://example.com" className="w-full rounded-xl border border-color_3 bg-color_1 px-3 py-3 text-sm outline-none focus:border-color_6" /></label>}
        {kind === "note" && <label className="block space-y-1.5"><span className="text-sm font-medium">Your note</span><textarea required rows={6} maxLength={20000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write your thoughts here..." className="w-full resize-y rounded-xl border border-color_3 bg-color_1 px-3 py-3 text-sm outline-none focus:border-color_6" /></label>}
        <div className="grid gap-3 sm:grid-cols-2"><label className="block space-y-1.5"><span className="text-sm font-medium">Category</span><input maxLength={80} value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Work, learning, ideas..." className="w-full rounded-xl border border-color_3 bg-color_1 px-3 py-3 text-sm outline-none focus:border-color_6" /></label><label className="block space-y-1.5"><span className="text-sm font-medium">Tags</span><input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="design, research, read later" className="w-full rounded-xl border border-color_3 bg-color_1 px-3 py-3 text-sm outline-none focus:border-color_6" /></label></div>
        {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} disabled={isSaving} className="rounded-xl border border-color_3 px-4 py-3 text-sm font-semibold text-color_5">Cancel</button><button type="submit" disabled={isSaving} className="rounded-xl bg-color_6 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{isSaving ? "Saving..." : editingResource ? "Save changes" : "Save to Inbox"}</button></div>
      </form>
    </section>
  </div>;
}
