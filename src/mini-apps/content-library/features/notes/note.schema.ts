// =============================================================================
// NOTES (Keep private reading notes beside each saved resource)
// =============================================================================
import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const noteSchema: CollectionSchema = {
  collection: "notes",
  insert: z.object({
    userId: z.string().trim().min(1),
    contentId: z.string().trim().min(1),
    body: z.string().trim().max(5000),
    updatedAt: z.string().optional(),
  }),
  update: z.object({
    body: z.string().trim().max(5000).optional(),
    updatedAt: z.string().optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    userId: z.string().trim().min(1),
    contentId: z.string().trim().min(1),
    body: z.string().trim().max(5000),
    updatedAt: z.string().optional(),
    created_at: z.string().optional(),
  }),
};

export default noteSchema;
