// =============================================================================
// REVIEWS (Collect useful feedback on each resource)
// =============================================================================
import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const reviewSchema: CollectionSchema = {
  collection: "reviews",
  insert: z.object({
    userId: z.string().trim().min(1),
    userName: z.string().trim().min(1),
    contentId: z.string().trim().min(1),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().min(3).max(1000),
    isVisible: z.boolean().default(true),
    createdAt: z.string().optional(),
  }),
  update: z.object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    comment: z.string().trim().min(3).max(1000).optional(),
    isVisible: z.boolean().optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    userId: z.string().trim().min(1),
    userName: z.string().trim().min(1),
    contentId: z.string().trim().optional(),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().min(3).max(1000),
    isVisible: z.boolean().default(true),
    createdAt: z.string().optional(),
    created_at: z.string().optional(),
  }),
};

export default reviewSchema;
