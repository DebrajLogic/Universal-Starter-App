import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";
import { ReviewInputSchema, ReviewSchema, ReviewUpdateSchema } from "./reviews.types";

const reviewSchema: CollectionSchema = {
  collection: "ecom_reviews",
  insert: z.object({
    product_id: z.string().trim().min(1),
    user_id: z.string().trim().min(1),
    order_id: z.string().trim().min(1),
    customer_name: z.string().trim().min(1),
    rating: z.coerce.number().int().min(1).max(5),
    body: z.string().trim().min(1).max(1000),
    visible: z.boolean().default(true),
    verified_purchase: z.boolean().default(true),
  }),
  update: ReviewUpdateSchema.extend({
    visible: z.boolean().optional(),
    verified_purchase: z.boolean().optional(),
  }),
  record: ReviewSchema,
};

export default reviewSchema;
