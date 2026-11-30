import { z } from "zod";
import type { CollectionSchema } from "@/DB/validation/types";
import { ReviewInputSchema, ReviewSchema, ReviewUpdateSchema } from "./reviews.types";

const reviewSchema: CollectionSchema = {
  collection: "ecom_reviews",
  insert: ReviewInputSchema.extend({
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
