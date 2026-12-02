"use client";

// =============================================================================
// RESOURCE EDITOR VIEW (Keep the writing page focused on its layout)
// =============================================================================
import Link from "next/link";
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
import type { ResourceEditorProps } from "../resource-editor.types";
import type { ResourceType } from "../../../shared/types/content.types";
import { useResourceEditor } from "../hooks/useResourceEditor";
import { ResourceBodyEditor } from "./ResourceBodyEditor";
import { getFirstImageFromBody } from "../resource-editor.utils";
import { ResourceMarkdown } from "../../../shared/components/ResourceMarkdown";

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
    coverImageInputRef,
    message,
    setMessage,
    busy,
    publishedState,
    draftReady,
    draftRestored,
    previewOpen,
    setPreviewOpen,
    thumbnailDialogOpen,
    setThumbnailDialogOpen,
    thumbnailUrlDraft,
    setThumbnailUrlDraft,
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
    uploadCoverImage,
    saveResource,
    openTagPanel,
    addDraftTag,
    savePendingTags,
    saveEditedTag,
    removeTag,
    selectedCategory,
  } = useResourceEditor({ resource, categories });
  const automaticThumbnail = getFirstImageFromBody(values.body);
  const displayedThumbnail = values.thumbnailMode === "manual"
    ? values.thumbnail
    : automaticThumbnail;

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
          {/* Separate cover art and thumbnail so writers can shape both without leaving the page. */}
          <input
            ref={coverImageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Upload resource cover image"
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => {
              void uploadCoverImage(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
          <input
            ref={thumbnailInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Upload resource thumbnail"
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => {
              void uploadThumbnail(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
          <div
            data-inspector-name="INDEX-RESOURCE-EDITOR-COVER-HEADER"
            data-component="ResourceEditorCoverHeader"
            className={[
              "relative isolate min-h-44 cursor-pointer overflow-visible rounded-2xl px-4 py-5",
              "sm:px-7 sm:py-7",
              values.coverImage ? "text-white" : "bg-color_1 text-color_4",
            ].join(" ")}
            onClick={() => {
              setThumbnailDialogOpen(false);
              setCoverUrlDraft(
                values.coverImage.startsWith("data:image/") ? "" : values.coverImage,
              );
              setCoverDialogOpen(true);
            }}
          >
            {values.coverImage && (
              <>
                <img
                  src={values.coverImage}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 -z-20 h-full w-full rounded-2xl object-cover"
                />
                <span className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-r from-black/75 via-black/55 to-black/25" />
              </>
            )}
            <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <div className="relative shrink-0">
                <button
                  type="button"
                  data-inspector-name="INDEX-RESOURCE-EDITOR-THUMBNAIL-TRIGGER"
                  data-component="ResourceEditorThumbnailTrigger"
                  onClick={(event) => {
                    event.stopPropagation();
                    setCoverDialogOpen(false);
                    setThumbnailUrlDraft(
                      values.thumbnailMode === "manual" ? values.thumbnail : "",
                    );
                    setThumbnailDialogOpen((current) => !current);
                  }}
                  aria-label="Edit resource thumbnail"
                  aria-expanded={thumbnailDialogOpen}
                  className={[
                    "group relative flex h-16 w-16 items-center justify-center",
                    "overflow-hidden rounded-xl border border-color_3",
                    values.coverImage ? "bg-black/25 text-white" : "bg-color_2 text-color_5",
                    "shadow-sm transition hover:border-color_6",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_6",
                  ].join(" ")}
                >
                  {displayedThumbnail ? (
                    <img
                      src={displayedThumbnail}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex flex-col items-center gap-1 px-1 text-center">
                      <ImagePlus size={18} />
                      <span className="text-[9px] font-semibold">Thumbnail</span>
                    </span>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                    <ImagePlus size={18} />
                  </span>
                </button>

                {thumbnailDialogOpen && (
                  <div
                    data-inspector-name="INDEX-RESOURCE-EDITOR-THUMBNAIL-POPOVER"
                    data-component="ResourceEditorThumbnailPopover"
                    className={[
                      "absolute left-0 top-full z-40 mt-2",
                      "w-[min(320px,calc(100vw-48px))] rounded-2xl",
                      "border border-color_3 bg-color_2 p-4 text-color_4 shadow-2xl",
                    ].join(" ")}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold">Card thumbnail</h2>
                        <p className="mt-1 text-xs text-color_5">
                          This small image appears on resource cards.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setThumbnailDialogOpen(false)}
                        aria-label="Close thumbnail editor"
                        className="rounded-lg p-2 hover:bg-color_3"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <input
                      type="url"
                      value={thumbnailUrlDraft}
                      onChange={(event) => setThumbnailUrlDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          const url = thumbnailUrlDraft.trim();
                          if (url && !/^https?:\/\//i.test(url)) {
                            setMessage("Use an image URL that starts with http:// or https://.");
                            return;
                          }
                          changeField("thumbnail", url);
                          changeField("thumbnailMode", url ? "manual" : "automatic");
                          setThumbnailDialogOpen(false);
                        }
                        if (event.key === "Escape") setThumbnailDialogOpen(false);
                      }}
                      placeholder="https://example.com/thumbnail.webp"
                      aria-label="Thumbnail image URL"
                      className="mt-3 h-10 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none focus:border-color_6"
                    />
                    {thumbnailUrlDraft && /^https?:\/\//i.test(thumbnailUrlDraft) && (
                      <img
                        src={thumbnailUrlDraft}
                        alt="Thumbnail preview"
                        className="mt-3 h-24 w-full rounded-xl object-cover"
                      />
                    )}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => thumbnailInputRef.current?.click()}
                          className="rounded-lg border border-color_3 px-2.5 py-2 text-xs font-semibold hover:bg-color_3"
                        >
                          Upload
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            changeField("thumbnail", "");
                            changeField("thumbnailMode", "automatic");
                            setThumbnailUrlDraft("");
                            setThumbnailDialogOpen(false);
                          }}
                          className="rounded-lg px-2.5 py-2 text-xs font-semibold text-color_5 hover:bg-color_3"
                        >
                          Use article image
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const url = thumbnailUrlDraft.trim();
                          if (url && !/^https?:\/\//i.test(url)) {
                            setMessage("Use an image URL that starts with http:// or https://.");
                            return;
                          }
                          changeField("thumbnail", url);
                          changeField("thumbnailMode", url ? "manual" : "automatic");
                          setThumbnailDialogOpen(false);
                        }}
                        className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                    </div>
                    {values.thumbnailMode === "automatic" && automaticThumbnail && (
                      <p className="mt-3 text-[11px] text-color_5">
                        Using the first image in your article.
                      </p>
                    )}
                    {values.thumbnailMode === "automatic" && !automaticThumbnail && (
                      <p className="mt-3 text-[11px] text-color_5">
                        Add an image to the article and it appears here.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1" onClick={(event) => event.stopPropagation()}>
                <p className={[
                  "text-xs font-semibold uppercase tracking-[0.16em]",
                  values.coverImage ? "text-white/80" : "text-color_6",
                ].join(" ")}>
                  INDEX / WRITING STUDIO
                </p>
                <input
                  value={values.title}
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => changeField("title", event.target.value)}
                  maxLength={160}
                  placeholder="Give your resource a title"
                  aria-label="Resource title"
                  className={[
                    "mt-5 w-full border-0 bg-transparent p-0 text-3xl font-semibold",
                    "tracking-tight outline-none placeholder:opacity-70 sm:text-4xl",
                    values.coverImage ? "text-white placeholder:text-white/70" : "text-color_4 placeholder:text-color_5",
                  ].join(" ")}
                />
                <textarea
                  value={values.description}
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => changeField("description", event.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="Add a short introduction…"
                  aria-label="Short introduction"
                  className={[
                    "mt-4 w-full resize-none border-0 bg-transparent p-0 text-base",
                    "leading-7 outline-none placeholder:opacity-70",
                    values.coverImage ? "text-white/90 placeholder:text-white/70" : "text-color_5 placeholder:text-color_5",
                  ].join(" ")}
                />
              </div>
            </div>

            {coverDialogOpen && (
              <div
                data-inspector-name="INDEX-RESOURCE-EDITOR-COVER-POPOVER"
                data-component="ResourceEditorCoverPopover"
                className={[
                  "absolute right-3 top-14 z-40",
                  "w-[min(340px,calc(100vw-48px))] rounded-2xl",
                  "border border-color_3 bg-color_2 p-4 text-color_4 shadow-2xl",
                ].join(" ")}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Cover image</h2>
                    <p className="mt-1 text-xs text-color_5">
                      This wide image sits behind the title on the resource page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCoverDialogOpen(false)}
                    aria-label="Close cover image editor"
                    className="rounded-lg p-2 hover:bg-color_3"
                  >
                    <X size={15} />
                  </button>
                </div>
                <input
                  type="url"
                  value={coverUrlDraft}
                  onChange={(event) => setCoverUrlDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      const url = coverUrlDraft.trim();
                      if (url && !/^https?:\/\//i.test(url)) {
                        setMessage("Use an image URL that starts with http:// or https://.");
                        return;
                      }
                      changeField("coverImage", url);
                      setCoverDialogOpen(false);
                    }
                    if (event.key === "Escape") setCoverDialogOpen(false);
                  }}
                  placeholder="https://example.com/cover.webp"
                  aria-label="Cover image URL"
                  className="mt-3 h-10 w-full rounded-xl border border-color_3 bg-color_1 px-3 text-sm text-color_4 outline-none focus:border-color_6"
                />
                {coverUrlDraft && /^https?:\/\//i.test(coverUrlDraft) && (
                  <img
                    src={coverUrlDraft}
                    alt="Cover preview"
                    className="mt-3 max-h-28 w-full rounded-xl object-cover"
                  />
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        changeField("coverImage", "");
                        setCoverUrlDraft("");
                        setCoverDialogOpen(false);
                      }}
                      className="rounded-lg px-2 py-2 text-xs font-semibold text-color_5 hover:bg-color_3"
                    >
                      Remove cover
                    </button>
                    <button
                      type="button"
                      onClick={() => coverImageInputRef.current?.click()}
                      className="rounded-lg border border-color_3 px-2 py-2 text-xs font-semibold hover:bg-color_3"
                    >
                      Upload
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const url = coverUrlDraft.trim();
                      if (url && !/^https?:\/\//i.test(url)) {
                        setMessage("Use an image URL that starts with http:// or https://.");
                        return;
                      }
                      changeField("coverImage", url);
                      setCoverDialogOpen(false);
                    }}
                    className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}
          </div>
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
          {values.coverImage && (
            <img
              src={values.coverImage}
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
