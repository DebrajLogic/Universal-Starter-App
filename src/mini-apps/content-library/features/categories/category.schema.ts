// =============================================================================
// CATEGORIES (Give every resource a clear place to live)
// =============================================================================
import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const categorySchema: CollectionSchema = {
  collection: "categories",
  insert: z.object({
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(180).default(""),
    color: z.string().trim().default("indigo"),
  }),
  update: z.object({
    name: z.string().trim().min(2).max(50).optional(),
    description: z.string().trim().max(180).optional(),
    color: z.string().trim().optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(180).default(""),
    color: z.string().trim().default("indigo"),
    created_at: z.string().optional(),
  }),
};

export default categorySchema;
