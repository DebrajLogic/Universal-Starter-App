// SA-RESOURCE-HUB-RESOURCE-SCHEMA
// Reject broken links and incomplete records before they reach the database.
import { z } from "zod";

const resourceKind = z.enum(["link", "note", "file"]);
const resourceStatus = z.enum(["inbox", "active", "trash"]);
const tagsSchema = z.array(z.string().trim().min(1).max(32)).max(12);
const webUrlSchema = z.string().trim().url("Enter a valid web address.").refine(
  (value) => /^https?:\\/\\//i.test(value),
  "Use a web address that starts with http:// or https://.",
);

export const ResourceCreateSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(160),
  description: z.string().trim().max(1000).default(""),
  type: z.enum(["link", "note"]),
  url: webUrlSchema.optional(),
  content: z.string().trim().max(50000).optional(),
  tags: tagsSchema.default([]),
  collectionId: z.string().nullable().optional(),
}).superRefine((value, context) => {
  if (value.type === "link" && !value.url) {
    context.addIssue({ code: "custom", path: ["url"], message: "Add a web address." });
  }
  if (value.type === "note" && !value.content?.trim()) {
    context.addIssue({ code: "custom", path: ["content"], message: "Write a note first." });
  }
});

export const ResourceUpdateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  url: webUrlSchema.optional(),
  content: z.string().max(50000).optional(),
  tags: tagsSchema.optional(),
  collectionId: z.string().nullable().optional(),
  isFavorite: z.boolean().optional(),
  status: resourceStatus.optional(),
});

export const ResourceRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(1000).default(""),
  type: resourceKind,
  url: webUrlSchema.optional(),
  content: z.string().max(50000).optional(),
  fileId: z.string().uuid().optional(),
  fileName: z.string().max(255).optional(),
  mimeType: z.string().max(160).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  tags: tagsSchema.default([]),
  collectionId: z.string().nullable().default(null),
  isFavorite: z.boolean().default(false),
  status: resourceStatus,
  created_at: z.string().optional(),
  updated_at: z.string(),
});

const insert = z.object({
  userId: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(1000),
  type: resourceKind,
  url: z.string().url().optional(),
  content: z.string().max(50000).optional(),
  fileId: z.string().uuid().optional(),
  fileName: z.string().max(255).optional(),
  mimeType: z.string().max(160).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  tags: tagsSchema,
  collectionId: z.string().nullable(),
  isFavorite: z.boolean(),
  status: resourceStatus,
  updated_at: z.string(),
});

const update = z.object({
  title: z.string().min(1).max(160).optional(),
  description: z.string().max(1000).optional(),
  url: z.string().url().optional(),
  content: z.string().max(50000).optional(),
  fileId: z.string().uuid().optional(),
  fileName: z.string().max(255).optional(),
  mimeType: z.string().max(160).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  tags: tagsSchema.optional(),
  collectionId: z.string().nullable().optional(),
  isFavorite: z.boolean().optional(),
  status: resourceStatus.optional(),
  updated_at: z.string().optional(),
});

export default {
  collection: "resource_hub_resources",
  insert,
  update,
  record: ResourceRecordSchema,
};