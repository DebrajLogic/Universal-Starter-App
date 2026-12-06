// SA-RESOURCE-HUB-UNIVERSAL-RESOURCE-SCHEMA
// Accept many kinds of captures without splitting them into separate databases.
import { z } from "zod";

const resourceKind = z.enum([
  "link", "note", "idea", "tip", "file", "image", "audio", "code", "quote", "task",
]);
const resourceStatus = z.enum(["inbox", "active", "archive", "trash"]);
const taskStatus = z.enum(["todo", "doing", "done"]);
const tagsSchema = z.array(z.string().trim().min(1).max(32)).max(20);
const collectionIdsSchema = z.array(z.string().min(1)).max(50);
const webUrlSchema = z.string().trim().url("Enter a valid web address.").refine(
  (value) => /^https?:\/\//i.test(value),
  "Use a web address that starts with http:// or https://.",
);
const documentSchema = z.record(z.string(), z.unknown()).optional();

export const ResourceCreateSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(160),
  description: z.string().trim().max(1000).default(""),
  type: z.enum(["link", "note", "idea", "tip", "code", "quote", "task"]),
  url: webUrlSchema.optional(),
  content: z.string().max(100000).optional(),
  document: documentSchema,
  tags: tagsSchema.default([]),
  collectionId: z.string().nullable().optional(),
  collectionIds: collectionIdsSchema.optional(),
  codeLanguage: z.string().trim().max(40).optional(),
  taskStatus: taskStatus.optional(),
  dueAt: z.string().datetime().optional(),
  sourceTitle: z.string().trim().max(200).optional(),
  sourceUrl: webUrlSchema.optional(),
  derivedFromId: z.string().min(1).optional(),
  sourceSessionId: z.string().min(1).optional(),
  sourceBlockId: z.string().min(1).optional(),
}).superRefine((value, context) => {
  if (value.type === "link" && !value.url) {
    context.addIssue({ code: "custom", path: ["url"], message: "Add a web address." });
  }
});

export const ResourceUpdateSchema = z.object({
  type: resourceKind.optional(),
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  url: webUrlSchema.optional(),
  content: z.string().max(100000).optional(),
  document: documentSchema,
  tags: tagsSchema.optional(),
  collectionId: z.string().nullable().optional(),
  collectionIds: collectionIdsSchema.optional(),
  isFavorite: z.boolean().optional(),
  status: resourceStatus.optional(),
  codeLanguage: z.string().trim().max(40).optional(),
  taskStatus: taskStatus.optional(),
  dueAt: z.string().datetime().nullable().optional(),
  sourceTitle: z.string().trim().max(200).optional(),
  sourceUrl: webUrlSchema.optional(),
  derivedFromId: z.string().min(1).nullable().optional(),
});

export const ResourceRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(1000).default(""),
  type: resourceKind,
  url: webUrlSchema.optional(),
  content: z.string().max(100000).optional(),
  originalContent: z.string().max(100000).optional(),
  originalDocument: documentSchema,
  document: documentSchema,
  fileId: z.string().uuid().optional(),
  fileName: z.string().max(255).optional(),
  mimeType: z.string().max(160).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  tags: tagsSchema.default([]),
  collectionId: z.string().nullable().default(null),
  collectionIds: collectionIdsSchema.default([]),
  codeLanguage: z.string().max(40).optional(),
  taskStatus: taskStatus.optional(),
  dueAt: z.string().nullable().optional(),
  sourceTitle: z.string().max(200).optional(),
  sourceUrl: webUrlSchema.optional(),
  derivedFromId: z.string().optional(),
  sourceSessionId: z.string().optional(),
  sourceBlockId: z.string().optional(),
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
  url: webUrlSchema.optional(),
  content: z.string().max(100000).optional(),
  originalContent: z.string().max(100000).optional(),
  originalDocument: documentSchema,
  document: documentSchema,
  fileId: z.string().uuid().optional(),
  fileName: z.string().max(255).optional(),
  mimeType: z.string().max(160).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  tags: tagsSchema,
  collectionId: z.string().nullable(),
  collectionIds: collectionIdsSchema,
  codeLanguage: z.string().max(40).optional(),
  taskStatus: taskStatus.optional(),
  dueAt: z.string().optional(),
  sourceTitle: z.string().max(200).optional(),
  sourceUrl: webUrlSchema.optional(),
  derivedFromId: z.string().optional(),
  sourceSessionId: z.string().optional(),
  sourceBlockId: z.string().optional(),
  isFavorite: z.boolean(),
  status: resourceStatus,
  updated_at: z.string(),
});

const update = z.object({
  title: z.string().min(1).max(160).optional(),
  description: z.string().max(1000).optional(),
  type: resourceKind.optional(),
  url: webUrlSchema.optional(),
  content: z.string().max(100000).optional(),
  originalContent: z.string().max(100000).optional(),
  originalDocument: documentSchema,
  document: documentSchema,
  fileId: z.string().uuid().optional(),
  fileName: z.string().max(255).optional(),
  mimeType: z.string().max(160).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  tags: tagsSchema.optional(),
  collectionId: z.string().nullable().optional(),
  collectionIds: collectionIdsSchema.optional(),
  codeLanguage: z.string().max(40).optional(),
  taskStatus: taskStatus.optional(),
  dueAt: z.string().nullable().optional(),
  sourceTitle: z.string().max(200).optional(),
  sourceUrl: webUrlSchema.optional(),
  derivedFromId: z.string().nullable().optional(),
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
