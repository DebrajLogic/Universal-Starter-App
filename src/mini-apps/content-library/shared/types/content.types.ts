// =============================================================================
// CONTENT TYPES (One clear shape keeps every page in sync)
// =============================================================================
import { z } from "zod";

// This shape also reads older Content Library records without losing them.
function normalizeResource(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const row = value as Record<string, unknown>;
  const id = row.id ?? row.$id ?? row._id;
  const published = row.isPublished ?? row.published ?? false;
  const featured = row.isFeatured ?? row.featured ?? false;
  return {
    ...row,
    id: id === undefined ? undefined : String(id),
    title: row.title ?? row.name ?? "Untitled resource",
    slug: row.slug ?? String(id ?? "resource"),
    description: row.description ?? row.summary ?? "",
    body: row.body ?? "",
    type: row.type ?? "article",
    url: row.url ?? "",
    // Keep the old full-width cover visible while the card thumbnail becomes its own field.
    coverImage: row.coverImage ?? row.thumbnail ?? row.image ?? "",
    thumbnail: row.thumbnail ?? row.image ?? "",
    thumbnailMode: row.thumbnailMode ??
      ((row.thumbnail ?? row.image) ? "manual" : "automatic"),
    categoryId: row.categoryId ?? "",
    categoryName: row.categoryName ?? row.category ?? "",
    tags: Array.isArray(row.tags) ? row.tags : [],
    isPublished: published === true || published === "true",
    isFeatured: featured === true || featured === "true",
    createdBy: row.createdBy ?? row.created_by ?? "unknown",
    authorName: row.authorName ?? "",
    readTime: row.readTime ?? 5,
    created_at: row.created_at ?? row.createdAt,
  };
}

export const ResourceTypeSchema = z.enum([
  "article",
  "link",
  "video",
  "podcast",
  "document",
  "note",
  "file",
]);

const resourceFields = {
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().max(180).default(""),
  description: z.string().trim().max(2000).default(""),
  body: z.string().trim().max(750000).default(""),
  type: ResourceTypeSchema.default("article"),
  url: z.string().trim().max(2048).default(""),
  // Keep the full-width reader cover separate from the small card thumbnail.
  coverImage: z.string().trim().max(200000).default(""),
  // Allow a compressed uploaded thumbnail as well as a normal image URL.
  thumbnail: z.string().trim().max(200000).default(""),
  thumbnailMode: z.enum(["manual", "automatic"]).default("automatic"),
  categoryId: z.string().trim().default(""),
  categoryName: z.string().trim().default(""),
  tags: z.array(z.string().trim().min(1).max(30)).max(20).default([]),
  isPublished: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  createdBy: z.string().trim().min(1).default("admin"),
  authorName: z.string().trim().default(""),
  readTime: z.coerce.number().int().min(1).max(240).default(5),
};

export const ResourceSchema = z.preprocess(
  normalizeResource,
  z.object({
    id: z.string().trim().min(1),
    ...resourceFields,
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
  }),
);

export const ResourceInputSchema = z.object(resourceFields).extend({
  title: z.string().trim().min(3).max(160),
});
export const ResourceUpdateSchema = ResourceInputSchema.partial();

export type LibraryResource = z.infer<typeof ResourceSchema>;
export type ResourceInput = z.infer<typeof ResourceInputSchema>;
export type ResourceType = z.infer<typeof ResourceTypeSchema>;
