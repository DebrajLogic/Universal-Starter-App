import { z } from "zod";

export const ReviewSchema = z.object({
  id: z.string().trim().min(1),
  product_id: z.string().trim().min(1),
  user_id: z.string().trim().min(1),
  order_id: z.string().trim().min(1),
  customer_name: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1, "Choose a rating from 1 to 5 stars.").max(5, "Choose a rating from 1 to 5 stars."),
  body: z.string().trim().min(1, "Write a short review.").max(1000, "Review text must be 1,000 characters or fewer."),
  visible: z.boolean().default(true),
  verified_purchase: z.boolean().default(false),
  created_at: z.string().optional(),
});

export const ReviewInputSchema = ReviewSchema.omit({ id: true, visible: true, verified_purchase: true, created_at: true });
export const ReviewUpdateSchema = z.object({
  rating: ReviewSchema.shape.rating.optional(),
  body: ReviewSchema.shape.body.optional(),
});

export type Review = z.infer<typeof ReviewSchema>;
export type ReviewInput = z.infer<typeof ReviewInputSchema>;
export type ReviewFormValue = { rating: number; body: string };
export type ReviewRecord = Review;
export type ReviewModerationValue = { visible: boolean };
