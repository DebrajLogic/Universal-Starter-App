import { z } from "zod";

// ============================================================================
// RESOURCE HUB DATA SHAPES
// Keep file, link, note, and collection details consistent before saving.
// ============================================================================

export const ResourceKindSchema = z.enum(["file", "link", "note"]);
export const ResourceStatusSchema = z.enum(["inbox", "library", "trash"]);

export const ResourceCreateSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(160),
  description: z.string().trim().max(2000).default(""),
  kind: ResourceKindSchema,
  sourceUrl: z.string().trim().url("Enter a valid web address.").optional(),
  body: z.string().trim().max(20000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  category: z.string().trim().max(80).default(""),
  fileId: z.string().uuid().optional(),
  fileName: z.string().trim().max(255).optional(),
  mimeType: z.string().trim().max(160).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
}).superRefine((value, context) => {
  if (value.kind === "file" && (!value.fileId || !value.fileName)) {
    context.addIssue({ code: "custom", message: "Upload a file first.", path: ["fileId"] });
  }
  if (value.kind === "link" && !value.sourceUrl) {
    context.addIssue({ code: "custom", message: "Add a web address first.", path: ["sourceUrl"] });
  }
  if (value.kind === "note" && !value.body?.trim()) {
    context.addIssue({ code: "custom", message: "Write something in your note first.", path: ["body"] });
  }
});

export const ResourceUpdateSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  sourceUrl: z.string().trim().url("Enter a valid web address.").optional(),
  body: z.string().trim().max(20000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  category: z.string().trim().max(80).optional(),
});

export const ResourceRecordSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  title: z.string(),
  description: z.string().default(""),
  kind: ResourceKindSchema,
  status: ResourceStatusSchema,
  sourceUrl: z.string().optional(),
  body: z.string().optional(),
  fileId: z.string().optional(),
  fileName: z.string().optional(),
  mimeType: z.string().optional(),
  sizeBytes: z.number().optional(),
  tags: z.array(z.string()).default([]),
  category: z.string().default(""),
  collectionIds: z.array(z.string()).default([]),
  isFavorite: z.boolean().default(false),
  created_at: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const CollectionCreateSchema = z.object({
  name: z.string().trim().min(1, "Give your collection a name.").max(80),
  description: z.string().trim().max(300).default(""),
});

export const CollectionRecordSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  name: z.string(),
  description: z.string().default(""),
  created_at: z.string().optional(),
});

export type ResourceKind = z.infer<typeof ResourceKindSchema>;
export type ResourceStatus = z.infer<typeof ResourceStatusSchema>;
export type ResourceRecord = z.infer<typeof ResourceRecordSchema>;
export type ResourceCollectionRecord = z.infer<typeof CollectionRecordSchema>;
