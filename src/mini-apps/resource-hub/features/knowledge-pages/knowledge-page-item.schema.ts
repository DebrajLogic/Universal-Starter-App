// SA-GATHER-KNOWLEDGE-PAGE-ITEM-SCHEMA
// Link a capture to many article pages without copying or changing its source.
import { z } from "zod";

export const KnowledgePageItemRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  pageId: z.string().min(1),
  resourceId: z.string().min(1),
  sectionTitle: z.string().max(100).default("Collected material"),
  sortOrder: z.number().int().nonnegative().default(0),
  created_at: z.string().optional(),
});

export default {
  collection: "resource_hub_knowledge_page_items",
  insert: z.object({
    userId: z.string().min(1),
    pageId: z.string().min(1),
    resourceId: z.string().min(1),
    sectionTitle: z.string().max(100),
    sortOrder: z.number().int().nonnegative(),
  }),
  update: z.object({
    sectionTitle: z.string().max(100).optional(),
    sortOrder: z.number().int().nonnegative().optional(),
  }),
  record: KnowledgePageItemRecordSchema,
};
