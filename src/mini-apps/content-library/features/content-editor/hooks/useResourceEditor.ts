"use client";

// =============================================================================
// RESOURCE EDITOR HOOK (Keep form work out of the page layout)
// =============================================================================
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createResource,
  updateResource,
} from "../../content/actions";
import type { LibraryResource } from "../../../shared/types/content.types";
import {
  buildResourcePayload,
  createEditorValues,
  prepareResourceThumbnail,
  restoreEditorValues,
} from "../resource-editor.utils";
import type {
  CategoryOption,
  EditorValues,
} from "../resource-editor.types";

type UseResourceEditorOptions = {
  resource?: LibraryResource;
  categories: CategoryOption[];
};

export function useResourceEditor({
  resource,
  categories,
}: UseResourceEditorOptions) {
  const router = useRouter();
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const coverImageInputRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<EditorValues>(
    () => createEditorValues(resource),
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [publishedState, setPublishedState] = useState(
    resource?.isPublished ?? false,
  );
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [thumbnailDialogOpen, setThumbnailDialogOpen] = useState(false);
  const [thumbnailUrlDraft, setThumbnailUrlDraft] = useState("");
  const [coverDialogOpen, setCoverDialogOpen] = useState(false);
  const [coverUrlDraft, setCoverUrlDraft] = useState("");
  const [tagPanelOpen, setTagPanelOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [pendingTags, setPendingTags] = useState<string[]>([]);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingTagValue, setEditingTagValue] = useState("");
  const draftKey = "index-resource-draft-" + (resource?.id || "new");

  // Recover the last browser draft before the safety copy starts.
  useEffect(() => {
    try {
      const savedDraft = window.localStorage.getItem(draftKey);

      if (savedDraft) {
        const restoredValues = restoreEditorValues(savedDraft);

        if (restoredValues) {
          setValues(restoredValues);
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

  // Change one field without copying form logic into the screen.
  function changeField<K extends keyof EditorValues>(
    key: K,
    value: EditorValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  // Prepare the small card thumbnail without changing the full-width cover.
  async function uploadThumbnail(file?: File) {
    if (!file) return;

    try {
      const thumbnail = await prepareResourceThumbnail(file);

      changeField("thumbnail", thumbnail);
      changeField("thumbnailMode", "manual");
      setThumbnailDialogOpen(false);
      setMessage("Thumbnail ready. Save or publish to keep it.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not upload this image.",
      );
    }
  }

  // Prepare the full-width cover without changing the small card thumbnail.
  async function uploadCoverImage(file?: File) {
    if (!file) return;

    try {
      const coverImage = await prepareResourceThumbnail(file);
      changeField("coverImage", coverImage);
      setCoverDialogOpen(false);
      setMessage("Cover image ready. Save or publish to keep it.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not upload this cover image.",
      );
    }
  }

  // Save once through the existing server action, then refresh the page data.
  async function saveResource(isPublished: boolean) {
    if (values.title.trim().length < 3) {
      setMessage("Add a title with at least 3 characters before saving.");
      return;
    }

    setBusy(true);
    setMessage("");

    const payload = buildResourcePayload(values, categories, isPublished);

    try {
      if (resource) {
        await updateResource(resource.id, payload);
        setPublishedState(isPublished);
        window.localStorage.removeItem(draftKey);
        setDraftReady(false);
        setMessage(isPublished ? "Resource published." : "Draft saved.");
        router.refresh();
      } else {
        await createResource(payload);
        setPublishedState(isPublished);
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

  // Keep tag edits local; one resource save writes the final list.
  function openTagPanel() {
    setPendingTags(values.tags);
    setTagDraft("");
    setTagPanelOpen(true);
    setEditingTag(null);
  }

  function addDraftTag() {
    const nextTag = tagDraft.trim().replace(/,/g, "").slice(0, 30);

    if (!nextTag) return;

    setPendingTags((current) =>
      current.some((tag) => tag.toLowerCase() === nextTag.toLowerCase())
        ? current
        : [...current, nextTag].slice(0, 20),
    );
    setTagDraft("");
  }

  function savePendingTags() {
    changeField("tags", pendingTags);
    setTagPanelOpen(false);
  }

  function saveEditedTag() {
    if (!editingTag) return;

    const nextTag = editingTagValue.trim().replace(/,/g, "").slice(0, 30);

    if (!nextTag) return;

    changeField(
      "tags",
      [...new Set(values.tags.map((tag) =>
        tag === editingTag ? nextTag : tag,
      ))],
    );
    setEditingTag(null);
  }

  function removeTag(tagToRemove: string) {
    changeField("tags", values.tags.filter((tag) => tag !== tagToRemove));
    setEditingTag(null);
  }

  const selectedCategory = categories.find(
    (item) => item.id === values.categoryId,
  );

  return {
    values,
    changeField,
    setMessage,
    thumbnailInputRef,
    coverImageInputRef,
    message,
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
  };
}
