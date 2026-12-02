"use client";

// =============================================================================
// RESOURCE EDITOR (Keep the whole writing process on one calm page)
// =============================================================================
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Eye,
  ImagePlus,
  Save,
  Send,
  Settings2,
  Trash2,
} from "lucide-react";
import type { LibraryResource, ResourceType } from "../../content/content.types";
import { createResource, updateResource } from "../../content/content.actions";
import { ResourceBodyEditor } from "./ResourceBodyEditor";
import { ResourceMarkdown } from "../../../shared/components/ResourceMarkdown";

type CategoryOption = { id: string; name: string };
type ResourceRevision = {
  id: string;
  savedAt: string;
  savedBy: string;
  snapshot: Record<string, unknown>;
};

type EditorValues = {
  title: string;
  slug: string;
  description: string;
  body: string;
  type: ResourceType;
  url: string;
  thumbnail: string;
  categoryId: string;
  tags: string;
  readTime: string;
  isFeatured: boolean;
  authorName: string;
};

const emptyValues: EditorValues = {
  title: "",
  slug: "",
  description: "",
  body: "",
  type: "article",
  url: "",
  thumbnail: "",
  categoryId: "",
  tags: "",
  readTime: "5",
  isFeatured: false,
  authorName: "",
};

// =============================================================================
// EDITOR VIEW (Put writing first and keep publishing details out of the way)
// =============================================================================

export type ResourceEditorProps = {
  resource?: LibraryResource;
  categories: CategoryOption[];
  revisions?: ResourceRevision[];
};

export function ResourceEditor({
  resource,
  categories,
  revisions = [],
}: ResourceEditorProps) {
  const router = useRouter();
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  // Load the selected resource or start with a clean writing page.
  const [values, setValues] = useState<EditorValues>(
    resource
      ? {
          title: resource.title,
          slug: resource.slug || "",
          description: resource.description || "",
          body: resource.body || "",
          type: resource.type,
          url: resource.url || "",
          thumbnail: resource.thumbnail || "",
          categoryId: resource.categoryId || "",
          tags: resource.tags.join(", "),
          readTime: String(resource.readTime),
          isFeatured: resource.isFeatured,
          authorName: resource.authorName || "",
        }
      : emptyValues,
  );

  // Keep save feedback short and close to the writing actions.
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const draftKey = "index-resource-draft-" + (resource?.id || "new");

  // Recover the last browser draft before the safety copy starts.
  useEffect(() => {
    try {
      const savedDraft = window.localStorage.getItem(draftKey);

      if (savedDraft) {
        const parsed = JSON.parse(savedDraft) as { values?: EditorValues };

        if (parsed.values && typeof parsed.values.title === "string") {
          setValues(parsed.values);
          setDraftRestored(true);
        }
      }
    } catch {
      window.localStorage.removeItem(draftKey);
    }

    setDraftLoaded(true);
  }, [draftKey]);

  // Keep a local safety copy so a closed tab does not erase fresh writing.
  useEffect(() => {
    if (!draftLoaded) return;

    const saveTimer = window.setTimeout(() => {
      window.localStorage.setItem(
        draftKey,
        JSON.stringify({ values, savedAt: new Date().toISOString() }),
      );
      setDraftReady(true);
    }, 700);

    return () => window.clearTimeout(saveTimer);
  }, [values, draftKey, draftLoaded]);

  // Update one setting without moving the writer away from the page.
  function changeField<K extends keyof EditorValues>(
    key: K,
    value: EditorValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  // Compress cover images before saving so cards load quickly on every screen.
  async function uploadThumbnail(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Choose an image file for the resource thumbnail.");
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1400 / bitmap.width, 1000 / bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This image could not be prepared.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();

      let quality = 0.82;
      let blob: Blob | null = null;
      while (quality >= 0.42) {
        blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", quality),
        );
        if (blob && blob.size <= 140000) break;
        quality -= 0.1;
      }

      if (!blob || blob.size > 140000) {
        throw new Error("This image is too large. Try a smaller image.");
      }

      const reader = new FileReader();
      const thumbnail = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(
          new Error("This image could not be read."),
        );
        reader.readAsDataURL(blob as Blob);
      });

      changeField("thumbnail", thumbnail);
      setMessage("Thumbnail ready. Save or publish to keep it.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not upload this image.",
      );
    }
  }

  // Save the writing as a draft or publish it for readers.
  async function saveResource(isPublished: boolean) {
    if (values.title.trim().length < 3) {
      setMessage("Add a title with at least 3 characters before saving.");
      return;
    }

    setBusy(true);
    setMessage("");

    const category = categories.find((item) => item.id === values.categoryId);
    const payload = {
      ...values,
      categoryName: category?.name || "",
      tags: values.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      readTime: Number(values.readTime),
      isPublished,
    };

    try {
      if (resource) {
        await updateResource(resource.id, payload);
        window.localStorage.removeItem(draftKey);
        setDraftReady(false);
        setMessage(isPublished ? "Resource published." : "Draft saved.");
        router.refresh();
      } else {
        await createResource(payload);
        window.localStorage.removeItem(draftKey);
        setDraftReady(false);
        setMessage(isPublished ? "Resource published." : "Draft saved.");
        router.push("/content_library/admin/content");
        router.refresh();
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save this resource.",
      );
    } finally {
      setBusy(false);
    }
  }

  // Show the selected category in the small reader preview.
  const selectedCategory = categories.find((item) => item.id === values.categoryId);

  return (
    <div
      data-inspector-name="INDEX-FEATURE-RESOURCE-EDITOR"
      data-component="ResourceEditor"
      className="mx-auto max-w-5xl"
    >
      {/* ========================================================================= */}
      {/* STICKY ACTION BAR (Save or publish without leaving the writing page)     */}
      {/* ========================================================================= */}
      <div className="sticky top-0 z-20 -mx-3 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-color_3 bg-color_1/95 px-3 py-3 backdrop-blur sm:-mx-5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/content_library/admin/content"
            aria-label="Back to resources"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-color_3 hover:bg-color_2"
          >
            <ArrowLeft size={17} />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {resource ? "Edit resource" : "New resource"}
            </p>
            <p role="status" className="text-xs text-color_5">
              {draftRestored
                ? "Recovered a draft from this device"
                : draftReady
                  ? "Safety copy saved on this device"
                  : "Changes save on this device as you write"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void saveResource(false)}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full border border-color_3 px-3 py-2.5 text-xs font-semibold hover:bg-color_2 disabled:opacity-50 sm:px-4 sm:text-sm"
          >
            <Save size={15} />
            <span className="hidden sm:inline">Save draft</span>
            <span className="sm:hidden">Save</span>
          </button>
          <button
            type="button"
            onClick={() => void saveResource(true)}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-color_6 px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:px-4 sm:text-sm"
          >
            <Send size={15} />
            {busy ? "Saving..." : "Publish"}
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ONE WRITING PAGE (Title, summary, and every content block stay together) */}
      {/* ========================================================================= */}
      <main className="overflow-hidden rounded-3xl border border-color_3 bg-color_2 shadow-sm">
        <div className="px-5 pb-5 pt-7 sm:px-10 sm:pt-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
            INDEX / WRITING STUDIO
          </p>
          <input
            value={values.title}
            onChange={(event) => changeField("title", event.target.value)}
            maxLength={160}
            placeholder="Give your resource a title"
            aria-label="Resource title"
            className="mt-5 w-full border-0 bg-transparent p-0 text-3xl font-semibold tracking-tight text-color_4 outline-none placeholder:text-color_5 sm:text-4xl"
          />
          <textarea
            value={values.description}
            onChange={(event) => changeField("description", event.target.value)}
            rows={2}
            maxLength={500}
            placeholder="Add a short introduction…"
            aria-label="Short introduction"
            className="mt-4 w-full resize-none border-0 bg-transparent p-0 text-base leading-7 text-color_5 outline-none placeholder:text-color_5"
          />
        </div>

        <div className="border-t border-color_3">
          <ResourceBodyEditor
            value={values.body}
            onChange={(body) => changeField("body", body)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-color_3 px-5 py-4 sm:px-10">
          <div className="flex items-center gap-2 text-xs text-color_5">
            <Check size={14} className="text-color_6" />
            Your writing has a local safety copy
          </div>
          <button
            type="button"
            onClick={() => setPreviewOpen((current) => !current)}
            className="inline-flex items-center gap-2 rounded-full border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_1"
          >
            <Eye size={14} />
            {previewOpen ? "Hide preview" : "Preview article"}
          </button>
        </div>
      </main>

      {/* ========================================================================= */}
      {/* READER PREVIEW (Check the article without opening another screen)         */}
      {/* ========================================================================= */}
      {previewOpen && (
        <section className="mt-6 rounded-3xl border border-color_3 bg-color_2 p-5 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-wide text-color_6">
            {selectedCategory?.name || values.type}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">
            {values.title || "Your resource title"}
          </h2>
          <p className="mt-3 text-base leading-7 text-color_5">
            {values.description}
          </p>
          {values.thumbnail && (
            <img
              src={values.thumbnail}
              alt=""
              className="mt-7 max-h-96 w-full rounded-2xl object-cover"
            />
          )}
          <div className="mx-auto mt-8 max-w-3xl">
            {values.body.trim() ? (
              <ResourceMarkdown body={values.body} />
            ) : (
              <p className="text-sm text-color_5">
                Your article preview appears here as you write.
              </p>
            )}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* PUBLISHING DETAILS (Keep admin settings available but out of the way)     */}
      {/* ========================================================================= */}
      <details className="mt-6 rounded-2xl border border-color_3 bg-color_2">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
          <span className="flex items-center gap-3">
            <Settings2 size={17} className="text-color_6" />
            <span>
              <strong className="block text-sm">Publishing details</strong>
              <span className="mt-1 block text-xs text-color_5">
                Category, tags, cover image, author, and other settings
              </span>
            </span>
          </span>
          <span className="text-xs text-color_5">Optional</span>
        </summary>
        <div className="grid gap-4 border-t border-color_3 p-5 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Resource type
            <select
              value={values.type}
              onChange={(event) =>
                changeField("type", event.target.value as ResourceType)
              }
              className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
            >
              <option value="article">Article</option>
              <option value="link">Link</option>
              <option value="video">Video</option>
              <option value="podcast">Podcast</option>
              <option value="document">Document</option>
              <option value="note">Note</option>
              <option value="file">File</option>
            </select>
          </label>

          <label className="text-sm font-medium">
            Category
            <select
              value={values.categoryId}
              onChange={(event) => changeField("categoryId", event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
            >
              <option value="">Uncategorized</option>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium sm:col-span-2">
            Tags
            <input
              value={values.tags}
              onChange={(event) => changeField("tags", event.target.value)}
              placeholder="design, research, tools"
              className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
            />
          </label>

          <label className="text-sm font-medium sm:col-span-2">
            Original source URL
            <input
              type="url"
              value={values.url}
              onChange={(event) => changeField("url", event.target.value)}
              placeholder="https://"
              className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
            />
          </label>

          <div className="space-y-3 text-sm font-medium sm:col-span-2">
            <span>Resource thumbnail</span>
            <input
              ref={thumbnailInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="Upload resource thumbnail"
              onChange={(event) => {
                void uploadThumbnail(event.target.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
            {values.thumbnail ? (
              <div className="overflow-hidden rounded-xl border border-color_3 bg-color_1">
                <img
                  src={values.thumbnail}
                  alt="Resource thumbnail preview"
                  className="max-h-56 w-full object-cover"
                />
                <div className="flex flex-wrap gap-2 p-3">
                  <button
                    type="button"
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_2"
                  >
                    <ImagePlus size={14} /> Replace image
                  </button>
                  <button
                    type="button"
                    onClick={() => changeField("thumbnail", "")}
                    className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold text-color_5 hover:bg-color_2"
                  >
                    <Trash2 size={14} /> Remove image
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => thumbnailInputRef.current?.click()}
                className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-color_3 bg-color_1 px-4 py-5 text-color_5 transition hover:border-color_6 hover:text-color_4"
              >
                <ImagePlus size={22} />
                <span className="text-sm font-semibold">Upload thumbnail</span>
                <span className="text-xs">Choose an image from your device</span>
              </button>
            )}
            <label className="block text-xs font-medium text-color_5">
              Or paste an image URL
              <input
                type="url"
                value={values.thumbnail.startsWith("data:image/")
                  ? ""
                  : values.thumbnail}
                onChange={(event) =>
                  changeField("thumbnail", event.target.value)
                }
                placeholder="https://"
                className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4"
              />
            </label>
          </div>

          <label className="text-sm font-medium">
            Author
            <input
              value={values.authorName}
              onChange={(event) => changeField("authorName", event.target.value)}
              placeholder="Index editors"
              className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
            />
          </label>

          <label className="text-sm font-medium">
            Reading time (minutes)
            <input
              type="number"
              min="1"
              max="240"
              value={values.readTime}
              onChange={(event) => changeField("readTime", event.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
            />
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_1 p-4 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={values.isFeatured}
              onChange={(event) => changeField("isFeatured", event.target.checked)}
              className="h-4 w-4 accent-current"
            />
            <span>
              <strong className="block">Feature on Explore</strong>
              <span className="mt-1 block text-xs text-color_5">
                Give this resource a place in the editor's picks.
              </span>
            </span>
          </label>
        </div>
      </details>

      {/* ========================================================================= */}
      {/* VERSION HISTORY (Keep earlier writing available for a careful review)    */}
      {/* ========================================================================= */}
      {resource && revisions.length > 0 && (
        <details className="mt-4 rounded-2xl border border-color_3 bg-color_2">
          <summary className="cursor-pointer px-5 py-4 text-sm font-semibold">
            Version history ({revisions.length})
          </summary>
          <div className="space-y-3 border-t border-color_3 p-5">
            {revisions.map((revision) => (
              <details key={revision.id} className="rounded-xl border border-color_3 p-4">
                <summary className="cursor-pointer text-sm font-semibold">
                  {String(revision.snapshot.title || "Previous version")}
                </summary>
                <p className="mt-2 text-xs text-color_5">
                  {revision.savedAt
                    ? new Date(revision.savedAt).toLocaleString()
                    : "Saved earlier"}
                </p>
                <p className="mt-2 text-sm leading-6 text-color_5">
                  {String(revision.snapshot.description || "")}
                </p>
                <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-color_1 p-3 text-xs leading-5">
                  {String(revision.snapshot.body || "No body content in this version.")}
                </pre>
              </details>
            ))}
          </div>
        </details>
      )}

      {/* ========================================================================= */}
      {/* SAVE FEEDBACK (Show the result without interrupting the writing flow)    */}
      {/* ========================================================================= */}
      {message && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-color_3 bg-color_2 p-3 text-sm text-color_5"
        >
          {message}
        </p>
      )}
    </div>
  );
}
