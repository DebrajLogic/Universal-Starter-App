// =============================================================================
// COLLECTIONS (Let readers group saved resources their own way)
// =============================================================================
import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const collectionSchema: CollectionSchema = {
  collection: "collections",
  insert: z.object({
    userId: z.string().trim().min(1),
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(240).default(""),
    contentIds: z.array(z.string()).default([]),
  }),
  update: z.object({
    name: z.string().trim().min(2).max(60).optional(),
    description: z.string().trim().max(240).optional(),
    contentIds: z.array(z.string()).optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    userId: z.string().trim().min(1),
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(240).default(""),
    contentIds: z.array(z.string()).default([]),
    created_at: z.string().optional(),
  }),
};

export default collectionSchema;
