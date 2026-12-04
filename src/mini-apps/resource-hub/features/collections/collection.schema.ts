// SA-RESOURCE-HUB-COLLECTION-SCHEMA
// Keep collection names short and valid before they are saved.
import { z } from "zod";

export const CollectionCreateSchema = z.object({
  name: z.string().trim().min(2, "Use at least two characters.").max(60),
  description: z.string().trim().max(240).default(""),
});

export const CollectionUpdateSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(240).optional(),
});

export const CollectionRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  name: z.string().min(2).max(60),
  description: z.string().max(240).default(""),
  created_at: z.string().optional(),
  updated_at: z.string(),
});

export default {
  collection: "resource_hub_collections",
  insert: z.object({
    userId: z.string().min(1),
    name: z.string().min(2).max(60),
    description: z.string().max(240),
    updated_at: z.string(),
  }),
  update: z.object({
    name: z.string().min(2).max(60).optional(),
    description: z.string().max(240).optional(),
    updated_at: z.string().optional(),
  }),
  record: CollectionRecordSchema,
};