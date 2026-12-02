"use client";

// =============================================================================
// RESOURCE EDITOR VIEW (Keep the writing page focused on its layout)
// =============================================================================
import {
  ArrowLeft,
  Check,
  Eye,
  ImagePlus,
  Save,
  Send,
  Settings2,
  X,
} from "lucide-react";
import {
  type ResourceEditorProps,
} from "../resource-editor.types";
import { useResourceEditor } from "../hooks/useResourceEditor";
import { ResourceBodyEditor } from "./ResourceBodyEditor";
import { ResourceMarkdown } from "../../../shared/components/ResourceMarkdown";

// =============================================================================
// EDITOR VIEW (Put writing first and keep publishing details out of the way)
// =============================================================================

export type ResourceEditorProps = {
  resource?: LibraryResource;
  categories: CategoryOption[];
  revisions?: ResourceRevision[];
  availableTags?: string[];
};

export function ResourceEditor({
  resource,
  categories,
  revisions = [],
  availableTags = [],
}: ResourceEditorProps) {
  const {
    values,
    changeField,
    thumbnailInputRef,
    message,
    setMessage,
    busy,
    publishedState,
    draftReady,
    draftRestored,
    previewOpen,
    setPreviewOpen,
    coverDialogOpen,
    setCoverDialogOpen,
    coverUrlDraft,
    setCoverUrlDraft,
    tagPanelOpen,
    setTagPanelOpen,
    tagDraft,
    setTagDraft,
    pendingTags,
    setPendingTags,
    editingTag,
    setEditingTag,
    editingTagValue,
    setEditingTagValue,
    uploadThumbnail,
    saveResource,
    openTagPanel,
    addDraftTag,
    savePendingTags,
    saveEditedTag,
    removeTag,
    selectedCategory,
  } = useResourceEditor({ resource, categories });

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
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span
            data-inspector-name="INDEX-RESOURCE-EDITOR-PUBLISH-STATUS"
            className={[
              "rounded-full border px-3 py-2 text-xs font-semibold",
              publishedState
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                : "border-color_3 bg-color_2 text-color_5",
            ].join(" ")}
          >
            {busy ? "Saving…" : publishedState ? "Live" : "Draft"}
          </span>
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
      <main className="overflow-visible rounded-3xl border border-color_3 bg-color_2 shadow-sm">
        <div className="px-5 pb-5 pt-5 sm:px-10 sm:pt-7">
          {/* COVER IMAGE (Give each resource a visual readers can spot fast) */}
          <input
            ref={thumbnailInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Upload resource cover image"
            onChange={(event) => {
              void uploadThumbnail(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
          <div
            data-inspector-name="INDEX-RESOURCE-EDITOR-COVER-AREA"
            className="group relative mb-7"
          >
            <button
              type="button"
              onClick={() => {
                setCoverUrlDraft(values.thumbnail.startsWith("data:image/") ? "" : values.thumbnail);
                setCoverDialogOpen(true);
              }}
              aria-label="Add or change resource cover image"
              className={[
                "relative flex min-h-28 w-full items-center justify-center overflow-hidden",
                "rounded-2xl border border-dashed border-color_3 bg-color_1",
                "transition hover:border-color_6 focus-visible:outline-none",
                "focus-visible:ring-2 focus-visible:ring-color_6 sm:min-h-40",
                values.thumbnail ? "border-solid" : "",
              ].join(" ")}
            >
              {values.thumbnail ? (
                <img
                  src={values.thumbnail}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <span className="flex flex-col items-center gap-2 text-color_5">
                  <ImagePlus size={24} />
                  <span className="text-sm font-semibold">Add a cover image</span>
                  <span className="text-xs">Click anywhere in this area to paste an image URL</span>
                </span>
              )}
              {values.thumbnail && (
                <span className="absolute inset-0 bg-black/15 transition group-hover:bg-black/30" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setCoverUrlDraft(values.thumbnail.startsWith("data:image/") ? "" : values.thumbnail);
                setCoverDialogOpen(true);
              }}
              aria-label="Paste cover image URL"
              title="Paste cover image URL"
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-black/55 text-white shadow-lg backdrop-blur transition hover:bg-black/75"
            >
              <ImagePlus size={17} />
            </button>
            {values.thumbnail && (
              <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                Click to change cover
              </span>
            )}
          </div>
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
          {/* TAGS (Make topics easy to add and change without extra database calls) */}
          <div
            data-inspector-name="INDEX-RESOURCE-EDITOR-TAGS"
            className="relative mt-4 flex flex-wrap items-center gap-2"
          >
            {values.tags.map((tag) => (
              <span key={tag} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTag(editingTag === tag ? null : tag);
                    setEditingTagValue(tag);
                    setTagPanelOpen(false);
                  }}
                  className="rounded-full border border-color_3 bg-color_1 px-3 py-1.5 text-xs font-semibold text-color_4 hover:border-color_6"
                >
                  {tag}
                </button>
                {editingTag === tag && (
                  <span className="absolute left-0 top-full z-30 mt-2 flex w-64 flex-col gap-2 rounded-xl border border-color_3 bg-color_2 p-3 shadow-xl">
                    <input
                      autoFocus
                      value={editingTagValue}
                      onChange={(event) => setEditingTagValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") saveEditedTag();
                        if (event.key === "Escape") setEditingTag(null);
                      }}
                      aria-label="Edit tag"
                      className="h-10 w-full rounded-lg border border-color_3 bg-color_1 px-3 text-sm"
                    />
                    {availableTags.length > 0 && (
                      <div className="max-h-24 overflow-y-auto">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-color_5">Available tags</p>
                        <div className="flex flex-wrap gap-1.5">
                          {availableTags.filter((item) => item !== tag).map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setEditingTagValue(item)}
                              className="rounded-full border border-color_3 px-2.5 py-1 text-[11px] hover:border-color_6"
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <span className="flex items-center justify-between gap-2">
                      <button type="button" onClick={() => removeTag(tag)} className="text-xs font-semibold text-red-600">Remove</button>
                      <span className="flex gap-2">
                        <button type="button" onClick={() => setEditingTag(null)} className="rounded-lg px-3 py-2 text-xs hover:bg-color_3">Cancel</button>
                        <button type="button" onClick={saveEditedTag} aria-label="Save tag" className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white"><Check size={14} /></button>
                      </span>
                    </span>
                  </span>
                )}
              </span>
            ))}
            <button
              type="button"
              onClick={tagPanelOpen ? () => setTagPanelOpen(false) : openTagPanel}
              className="rounded-full border border-dashed border-color_3 px-3 py-1.5 text-xs font-semibold text-color_5 hover:border-color_6 hover:text-color_4"
            >
              + Add tags
            </button>
            {tagPanelOpen && (
              <div className="absolute left-0 top-full z-30 mt-2 w-[min(360px,calc(100vw-48px))] rounded-2xl border border-color_3 bg-color_2 p-4 shadow-2xl">
                <div className="flex items-center justify-between gap-3">
                  <strong className="text-sm">Add tags</strong>
                  <button type="button" onClick={() => setTagPanelOpen(false)} aria-label="Close tags" className="rounded-lg p-1 hover:bg-color_3"><X size={15} /></button>
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={tagDraft}
                    onChange={(event) => setTagDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addDraftTag();
                      }
                    }}
                    maxLength={30}
                    placeholder="Type a new tag"
                    aria-label="New tag"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-color_3 bg-color_1 px-3 text-sm"
                  />
                  <button type="button" onClick={addDraftTag} className="rounded-lg border border-color_3 px-3 text-xs font-semibold hover:bg-color_3">Add</button>
                </div>
                {availableTags.length > 0 && (
                  <div className="mt-3 max-h-36 overflow-y-auto">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-color_5">Available tags</p>
                    <div className="flex flex-wrap gap-2">
                      {[...new Set(availableTags)].map((tag) => {
                        const isSelected = pendingTags.some((item) => item.toLowerCase() === tag.toLowerCase());
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setPendingTags((current) =>
                              isSelected
                                ? current.filter((item) => item.toLowerCase() !== tag.toLowerCase())
                                : [...current, tag].slice(0, 20)
                            )}
                            className={[
                              "rounded-full border px-3 py-1.5 text-xs",
                              isSelected ? "border-color_6 bg-color_6/10 text-color_4" : "border-color_3 hover:bg-color_3",
                            ].join(" ")}
                          >
                            {isSelected ? "✓ " : ""}{tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="mt-4 flex justify-end">
                  <button type="button" onClick={savePendingTags} className="inline-flex items-center gap-2 rounded-lg bg-color_6 px-4 py-2.5 text-xs font-semibold text-white">
                    <Check size={14} /> Save tags
                  </button>
                </div>
              </div>
            )}
          </div>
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

      {coverDialogOpen && (
        <div
          data-inspector-name="INDEX-RESOURCE-EDITOR-COVER-URL-POPOVER"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCoverDialogOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-color_3 bg-color_2 p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Cover image</h2>
                <p className="mt-1 text-xs text-color_5">Paste an image URL to give this resource a clear visual.</p>
              </div>
              <button type="button" onClick={() => setCoverDialogOpen(false)} aria-label="Close cover image popup" className="rounded-lg p-2 hover:bg-color_3"><X size={17} /></button>
            </div>
            <label className="mt-4 block text-xs font-semibold text-color_5">
              Image URL
              <input
                autoFocus
                type="url"
                value={coverUrlDraft}
                onChange={(event) => setCoverUrlDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    const url = coverUrlDraft.trim();
                    if (url && !/^https?:\/\//i.test(url)) {
                      setMessage("Use an image URL that starts with http:// or https://.");
                      return;
                    }
                    changeField("thumbnail", url);
                    setCoverDialogOpen(false);
                  }
                }}
                placeholder="https://example.com/cover.webp"
                className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4"
              />
            </label>
            {coverUrlDraft && /^https?:\/\//i.test(coverUrlDraft) && (
              <img src={coverUrlDraft} alt="Cover preview" className="mt-3 max-h-40 w-full rounded-xl object-cover" />
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <span className="flex gap-2">
                <button type="button" onClick={() => { changeField("thumbnail", ""); setCoverUrlDraft(""); setCoverDialogOpen(false); }} className="rounded-lg px-3 py-2 text-xs font-semibold text-color_5 hover:bg-color_3">Remove</button>
                <button type="button" onClick={() => thumbnailInputRef.current?.click()} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_3">Upload file</button>
              </span>
              <span className="flex gap-2">
                <button type="button" onClick={() => setCoverDialogOpen(false)} className="rounded-lg px-3 py-2 text-xs font-semibold hover:bg-color_3">Cancel</button>
                <button
                  type="button"
                  onClick={() => {
                    const url = coverUrlDraft.trim();
                    if (url && !/^https?:\/\//i.test(url)) {
                      setMessage("Use an image URL that starts with http:// or https://.");
                      return;
                    }
                    changeField("thumbnail", url);
                    setCoverDialogOpen(false);
                  }}
                  className="rounded-lg bg-color_6 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save cover
                </button>
              </span>
            </div>
          </div>
        </div>
      )}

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
              <strong className="block text-sm">Advanced Settings</strong>
              <span className="mt-1 block text-xs text-color_5">
                Resource type, category, source, author, and publishing options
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
            Original source URL
            <input
              type="url"
              value={values.url}
              onChange={(event) => changeField("url", event.target.value)}
              placeholder="https://"
              className="mt-2 h-11 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
            />
          </label>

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
