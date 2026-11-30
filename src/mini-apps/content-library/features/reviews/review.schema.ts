import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";

const reviewFields = {
  userId: z.string().trim().min(1),
  userName: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000),
  createdAt: z.string().trim().min(1),
  updatedAt: z.string().optional(),
};

const reviewSchema: CollectionSchema = {
  collection: "reviews",
  insert: z.object(reviewFields),
  update: z.object({
    rating: reviewFields.rating.optional(),
    comment: reviewFields.comment.optional(),
    updatedAt: z.string().optional(),
  }),
  record: z.object({
    id: z.string().trim().min(1),
    ...reviewFields,
  }),
};

export default reviewSchema;
