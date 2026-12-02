// =============================================================================
// RESOURCE EDITOR HELPERS (Prepare drafts and images before the writer saves)
// =============================================================================
import type { LibraryResource } from "../../shared/types/content.types";
import {
  EMPTY_EDITOR_VALUES,
  type CategoryOption,
  type EditorValues,
} from "./resource-editor.types";

// Start with a clean form or fill it with the resource being edited.
export function createEditorValues(
  resource?: LibraryResource,
): EditorValues {
  if (!resource) return { ...EMPTY_EDITOR_VALUES };

  return {
    title: resource.title,
    slug: resource.slug || "",
    description: resource.description || "",
    body: resource.body || "",
    type: resource.type,
    url: resource.url || "",
    coverImage: resource.coverImage || "",
    thumbnail: resource.thumbnail || "",
    thumbnailMode: resource.thumbnailMode ||
      (resource.thumbnail ? "manual" : "automatic"),
    categoryId: resource.categoryId || "",
    tags: resource.tags,
    readTime: String(resource.readTime),
    isFeatured: resource.isFeatured,
    authorName: resource.authorName || "",
  };
}

// Restore older browser drafts too, even when tags were saved as one string.
export function restoreEditorValues(savedDraft: string): EditorValues | null {
  const parsed = JSON.parse(savedDraft) as {
    values?: Omit<Partial<EditorValues>, "tags"> & {
      tags?: string | string[];
    };
  };

  if (!parsed.values || typeof parsed.values.title !== "string") {
    return null;
  }

  const tags = Array.isArray(parsed.values.tags)
    ? parsed.values.tags
        .filter((tag): tag is string => typeof tag === "string")
        .map((tag) => tag.trim())
        .filter(Boolean)
    : typeof parsed.values.tags === "string"
      ? parsed.values.tags.split(",").map((tag) => tag.trim()).filter(Boolean)
      : [];

  return {
    ...EMPTY_EDITOR_VALUES,
    ...parsed.values,
    // Older local drafts used the one image field as the full-width cover.
    coverImage: parsed.values.coverImage ?? parsed.values.thumbnail ?? "",
    tags,
  };
}

// Compress uploaded artwork so a cover looks sharp without slowing down cards.
export async function prepareResourceThumbnail(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose an image file for the resource thumbnail.");
  }

  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1400 / bitmap.width, 1000 / bitmap.height);
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close();
    throw new Error("This image could not be prepared.");
  }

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

  return new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("This image could not be read."));
    reader.readAsDataURL(blob as Blob);
  });
}

// Pick the first safe image when no manual thumbnail is selected.
export function getFirstImageFromBody(body: string): string {
  const markdownImages = Array.from(
    body.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/gi),
    (match) => ({ index: match.index || 0, source: match[1] }),
  );
  const htmlImages = Array.from(
    body.matchAll(
      /<img\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi,
    ),
    (match) => ({
      index: match.index || 0,
      source: match[1] || match[2] || match[3] || "",
    }),
  );

  const images = [...markdownImages, ...htmlImages]
    .sort((first, second) => first.index - second.index);

  for (const image of images) {
    const source = image.source.trim().replace(/&amp;/g, "&");
    const isWebImage = /^https?:\/\//i.test(source);
    const isEmbeddedImage = source.length <= 200000 &&
      /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(source);

    if (isWebImage || isEmbeddedImage) return source;
  }

  return "";
}

// Build one clean payload; the database action handles the actual save.
export function buildResourcePayload(
  values: EditorValues,
  categories: CategoryOption[],
  isPublished: boolean,
) {
  const category = categories.find((item) => item.id === values.categoryId);

  return {
    ...values,
    thumbnail: values.thumbnailMode === "manual"
      ? values.thumbnail
      : getFirstImageFromBody(values.body),
    categoryName: category?.name || "",
    tags: values.tags.map((tag) => tag.trim()).filter(Boolean),
    readTime: Number(values.readTime),
    isPublished,
  };
}
