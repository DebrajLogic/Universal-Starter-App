"use client";

// =============================================================================
// RESOURCE EDITOR (Create, preview, and publish useful library resources)
// =============================================================================
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, Save, Send } from "lucide-react";
import type {
  LibraryResource,
  ResourceType,
} from "../../../../features/content/content.types";
import {
  createResource,
  updateResource,
} from "../../../../features/content/content.actions";
import { ResourceBodyEditor } from "./ResourceBodyEditor";
import { ResourceMarkdown } from "../../../../shared/components/ResourceMarkdown";

type CategoryOption = {
  id: string;
  name: string;
};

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

export function ResourceEditor({
  resource,
  categories,
  revisions = [],
}: {
  resource?: LibraryResource;
  categories: CategoryOption[];
  revisions?: ResourceRevision[];
}) {
  const router = useRouter();

  // Load the selected resource or start with a clean draft.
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

  // Keep save feedback close to the buttons that control publishing.
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const draftKey = "index-resource-draft-" + (resource?.id || "new");

  // Recover the last browser draft before autosave starts.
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
      window.localStorage.setItem(draftKey, JSON.stringify({ values, savedAt: new Date().toISOString() }));
      setDraftReady(true);
    }, 700);
    return () => window.clearTimeout(saveTimer);
  }, [values, draftKey, draftLoaded]);

  // Update one field while keeping the rest of the draft untouched.
  function changeField<K extends keyof EditorValues>(
    key: K,
    value: EditorValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  // Save the resource as a draft or make it public in one clear action.
  async function saveResource(isPublished: boolean) {
    setBusy(true);
    setMessage("");

    const category = categories.find(
      (item) => item.id === values.categoryId,
    );
    const payload = {
      ...values,
      categoryName: category?.name || "",
      tags: values.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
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

  // Keep normal form submission aligned with the draft-save action.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveResource(false);
  }

  // Show the selected topic in the preview before publishing.
  const selectedCategory = categories.find(
    (item) => item.id === values.categoryId,
  );

  return (
    <div
      data-inspector-name="INDEX-ADMIN-RESOURCE-EDITOR"
      data-component="ResourceEditor"
      className="mx-auto max-w-7xl"
    >
      {/* ========================================================================= */}
      {/* EDITOR HEADER (Make the next step clear before writing begins)             */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/content_library/admin/content"
            className="inline-flex items-center gap-2 text-sm font-semibold text-color_5 hover:text-color_4"
          >
            <ArrowLeft size={15} /> Back to resources
          </Link>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
            Studio / Resource editor
          </p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
            {resource ? "Edit resource" : "Create a resource"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-color_5">
            Shape the story, check the preview, then save a draft or publish it.
          </p>
          <p role="status" className="mt-2 text-xs text-color_5">{draftRestored ? "Recovered a draft from this device." : draftReady ? "A safety copy is saved on this device." : "Your writing is saved on this device as you work."}</p>
        </div>
        <span className="rounded-full border border-color_3 bg-color_2 px-3 py-2 text-xs font-semibold text-color_5">
          {resource?.isPublished ? "Published resource" : "Draft workspace"}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-7">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* ========================================================================= */}
          {/* WRITING FIELDS (Keep every detail in one focused workspace)               */}
          {/* ========================================================================= */}
          <div className="min-w-0 space-y-5">
            <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="text-lg font-semibold">Resource details</h2>
                <p className="mt-1 text-sm text-color_5">
                  Start with a title readers can understand at a glance.
                </p>
              </div>

              <div className="space-y-4">
                <label className="block text-sm font-semibold">
                  Title
                  <input
                    required
                    minLength={3}
                    maxLength={160}
                    value={values.title}
                    onChange={(event) => changeField("title", event.target.value)}
                    placeholder="Give this resource a clear title"
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-4 text-sm font-normal text-color_4 outline-none focus:border-color_6"
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Short description
                  <textarea
                    value={values.description}
                    onChange={(event) => changeField("description", event.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="Tell readers why this resource is worth their time."
                    className="mt-2 w-full rounded-xl border border-color_3 bg-color_1 p-4 text-sm font-normal leading-6 text-color_4 outline-none focus:border-color_6"
                  />
                  <span className="mt-1 block text-right text-xs font-normal text-color_5">
                    {values.description.length}/500
                  </span>
                </label>

                <ResourceBodyEditor
                  value={values.body}
                  onChange={(value) => changeField("body", value)}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Organize the resource</h2>
              <p className="mt-1 text-sm text-color_5">
                Help readers find it through topics and search.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Resource type
                  <select
                    value={values.type}
                    onChange={(event) => changeField(
                      "type",
                      event.target.value as ResourceType,
                    )}
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm font-normal"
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

                <label className="block text-sm font-semibold">
                  Category
                  <select
                    value={values.categoryId}
                    onChange={(event) => changeField("categoryId", event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm font-normal"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold sm:col-span-2">
                  Tags
                  <input
                    value={values.tags}
                    onChange={(event) => changeField("tags", event.target.value)}
                    placeholder="design, research, tools"
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-4 text-sm font-normal outline-none focus:border-color_6"
                  />
                  <span className="mt-1 block text-xs font-normal text-color_5">
                    Separate each tag with a comma.
                  </span>
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Source and publishing</h2>
              <p className="mt-1 text-sm text-color_5">
                Add the original source and the details shown to readers.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold sm:col-span-2">
                  Original URL
                  <input
                    type="url"
                    value={values.url}
                    onChange={(event) => changeField("url", event.target.value)}
                    placeholder="https://"
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-4 text-sm font-normal outline-none focus:border-color_6"
                  />
                </label>

                <label className="block text-sm font-semibold sm:col-span-2">
                  Cover image URL
                  <input
                    type="url"
                    value={values.thumbnail}
                    onChange={(event) => changeField("thumbnail", event.target.value)}
                    placeholder="https://"
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-4 text-sm font-normal outline-none focus:border-color_6"
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Author name
                  <input
                    value={values.authorName}
                    onChange={(event) => changeField("authorName", event.target.value)}
                    placeholder="Index editors"
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-4 text-sm font-normal outline-none focus:border-color_6"
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Reading time (minutes)
                  <input
                    type="number"
                    min="1"
                    max="240"
                    value={values.readTime}
                    onChange={(event) => changeField("readTime", event.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-color_3 bg-color_1 px-4 text-sm font-normal outline-none focus:border-color_6"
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
            </section>
          </div>

          {/* ========================================================================= */}
          {/* LIVE PREVIEW (Show how the resource reads before it goes live)            */}
          {/* ========================================================================= */}
          <aside className="h-fit space-y-4 xl:sticky xl:top-6">
            <section className="overflow-hidden rounded-2xl border border-color_3 bg-color_2">
              <div className="flex items-center gap-2 border-b border-color_3 px-5 py-4">
                <Eye size={16} className="text-color_6" />
                <h2 className="text-sm font-semibold">Reader preview</h2>
              </div>
              {values.thumbnail && (
                <img
                  src={values.thumbnail}
                  alt=""
                  className="h-36 w-full object-cover"
                />
              )}
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-color_6">
                  {selectedCategory?.name || values.type}
                </p>
                <h3 className="mt-2 text-xl font-semibold">
                  {values.title || "Your resource title"}
                </h3>
                <p className="mt-2 text-sm leading-6 text-color_5">
                  {values.description || "Your short description appears here."}
                </p>
                <p className="mt-4 text-xs text-color_5">
                  {values.authorName || "Index editors"} · {values.readTime || "5"} min read
                </p>
                <div className="mt-5 max-h-[440px] overflow-y-auto border-t border-color_3 pt-4">
                  {values.body.trim() ? (
                    <ResourceMarkdown body={values.body} />
                  ) : (
                    <p className="text-sm text-color_5">
                      Your content preview appears here as you write.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {resource && revisions.length > 0 && (
              <section className="rounded-2xl border border-color_3 bg-color_2 p-5">
                <h2 className="text-sm font-semibold">Version history</h2>
                <p className="mt-1 text-xs text-color_5">Earlier versions are kept before each update.</p>
                <div className="mt-3 space-y-3">
                  {revisions.map((revision) => (
                    <details key={revision.id} className="border-t border-color_3 pt-3">
                      <summary className="cursor-pointer text-xs font-semibold">{String(revision.snapshot.title || "Previous version")}</summary>
                      <p className="mt-1 text-[11px] text-color_5">{revision.savedAt ? new Date(revision.savedAt).toLocaleString() : "Saved earlier"}</p>
                      <p className="mt-2 text-xs leading-5 text-color_5">{String(revision.snapshot.description || "No description in this version.")}</p>
                      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-color_1 p-3 text-xs leading-5">{String(revision.snapshot.body || "No body content in this version.")}</pre>
                    </details>
                  ))}
                </div>
              </section>
            )}
            <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
              <p className="text-sm font-semibold">Ready to save?</p>
              <p className="mt-1 text-xs leading-5 text-color_5">
                Save a draft to keep working later, or publish it for readers.
              </p>
              {message && (
                <p
                  role="status"
                  className="mt-4 rounded-xl border border-color_3 bg-color_1 p-3 text-sm text-color_5"
                >
                  {message}
                </p>
              )}
              <div className="mt-4 grid gap-2">
                <button
                  type="button"
                  onClick={() => void saveResource(false)}
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-color_3 px-4 py-3 text-sm font-semibold hover:bg-color_3 disabled:opacity-50"
                >
                  <Save size={16} />
                  {busy ? "Saving..." : "Save draft"}
                </button>
                <button
                  type="button"
                  onClick={() => void saveResource(true)}
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-color_6 px-4 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Send size={16} />
                  {busy ? "Saving..." : "Publish resource"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}
