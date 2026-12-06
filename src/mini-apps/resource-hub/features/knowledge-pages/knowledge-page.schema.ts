// SA-GATHER-KNOWLEDGE-PAGE-SCHEMA
// Validate article pages and their repeatable, rule-based capture filters.
import { z } from "zod";

const resourceKind = z.enum([
  "link", "note", "idea", "tip", "file", "image", "audio", "code", "quote", "task",
]);
const filtersSchema = z.object({
  query: z.string().trim().max(160).default(""),
  tags: z.array(z.string().trim().min(1).max(32)).max(20).default([]),
  collectionIds: z.array(z.string().min(1)).max(50).default([]),
  types: z.array(resourceKind).max(10).default([]),
  includeInbox: z.boolean().default(false),
  includeArchive: z.boolean().default(false),
  match: z.enum(["any", "all"]).default("any"),
});

const DEFAULT_FILTERS: z.infer<typeof filtersSchema> = {
  query: "",
  tags: [],
  collectionIds: [],
  types: [],
  includeInbox: false,
  includeArchive: false,
  match: "any",
};

const documentSchema = z.record(z.string(), z.unknown()).optional();

export const KnowledgePageCreateSchema = z.object({
  title: z.string().trim().min(1, "Give this page a title.").max(120),
  description: z.string().trim().max(500).default(""),
  document: documentSchema,
  filters: filtersSchema.default(DEFAULT_FILTERS),
});

export const KnowledgePageUpdateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  document: documentSchema,
  filters: filtersSchema.optional(),
  isFavorite: z.boolean().optional(),
});

export const KnowledgePageRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  title: z.string().min(1).max(120),
  description: z.string().max(500).default(""),
  document: documentSchema,
  filters: filtersSchema.default({}),
  isFavorite: z.boolean().default(false),
  created_at: z.string().optional(),
  updated_at: z.string(),
});

export default {
  collection: "resource_hub_knowledge_pages",
  insert: z.object({
    userId: z.string().min(1),
    title: z.string().min(1).max(120),
    description: z.string().max(500),
    document: documentSchema,
    filters: filtersSchema,
    isFavorite: z.boolean(),
    updated_at: z.string(),
  }),
  update: z.object({
    title: z.string().min(1).max(120).optional(),
    description: z.string().max(500).optional(),
    document: documentSchema,
    filters: filtersSchema.optional(),
    isFavorite: z.boolean().optional(),
    updated_at: z.string().optional(),
  }),
  record: KnowledgePageRecordSchema,
};
