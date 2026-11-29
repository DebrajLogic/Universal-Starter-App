import { z } from "zod";
import type { Product } from "../products/products.types";

export const CartLineSchema = z.object({
  product_id: z.string().trim().min(1, "A product is required."),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1.").max(99999, "Quantity is too high."),
});

export const CartRecordSchema = z.object({
  id: z.string().trim().min(1),
  user_id: z.string().trim().min(1),
  items: z.array(CartLineSchema).default([]),
});

export type CartLine = z.infer<typeof CartLineSchema>;
export type CartRecord = z.infer<typeof CartRecordSchema>;
export type CartDetail = CartLine & { product: Product };
export type CartOwner = string;
