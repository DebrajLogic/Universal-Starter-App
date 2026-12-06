// SA-ECOM-REVIEW-FEATURE-TYPES
// Keep review input rules here; the shared review record schema is reusable.

import { z } from "zod";

import { ReviewSchema } from "../../shared/record-schemas";
import type { Review } from "../../shared/types";

export { ReviewSchema };
export type { Review };

function normalizeReviewRow(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const row = value as Record<string, unknown>;
  const rawId = row.id ?? row.$id ?? row._id;
  const rawCreatedAt = row.created_at ?? row.$createdAt ?? row.createdAt;

  return {
    ...row,
    id: rawId === undefined || rawId === null ? undefined : String(rawId),
    created_at:
      rawCreatedAt instanceof Date
        ? rawCreatedAt.toISOString()
        : rawCreatedAt,
    body: row.body ?? row.comment ?? "",
    visible:
      row.visible == null
        ? true
        : row.visible === "false"
          ? false
          : row.visible === "true"
            ? true
            : row.visible,
    verified_purchase:
      row.verified_purchase == null
        ? false
        : row.verified_purchase === "false"
          ? false
          : row.verified_purchase === "true"
            ? true
            : row.verified_purchase,
  };
}

const ratingSchema = z.coerce
  .number()
  .int()
  .min(1, "Choose a rating from 1 to 5 stars.")
  .max(5, "Choose a rating from 1 to 5 stars.");
const bodySchema = z.string()
  .trim()
  .min(1, "Write a short review.")
  .max(1000, "Review text must be 1,000 characters or fewer.");

export const ReviewInputSchema = z.preprocess(
  normalizeReviewRow,
  z.object({
    product_id: z.string().trim().min(1, "Product is required."),
    user_id: z.string().trim().min(1),
    order_id: z.string().trim().min(1, "A delivered order is required."),
    customer_name: z.string().trim().min(1, "Your name is required."),
    rating: ratingSchema,
    body: bodySchema,
  }),
);

export const ReviewUpdateSchema = z.object({
  rating: ratingSchema.optional(),
  body: bodySchema.optional(),
});

export type ReviewInput = z.infer<typeof ReviewInputSchema>;
export type ReviewFormValue = { rating: number; body: string };
export type ReviewRecord = Review;
export type ReviewModerationValue = { visible: boolean };
