import { z } from "zod";
import type { Product } from "../products/products.types";

function normalizeCartRecord(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const row = value as Record<string, unknown>;
  const rawId = row.id ?? row.$id ?? row._id;
  const rawCreatedAt = row.created_at ?? row.$createdAt ?? row.createdAt;
  let items = row.items;
  if (items === undefined || items === null) items = [];
  if (typeof items === "string") {
    try { items = JSON.parse(items) as unknown; } catch { items = []; }
  }
  return {
    ...row,
    id: rawId === undefined || rawId === null ? undefined : String(rawId),
    user_id: row.user_id ?? row.owner_id,
    created_at: rawCreatedAt instanceof Date ? rawCreatedAt.toISOString() : rawCreatedAt,
    items,
  };
}

export const CartLineSchema = z.object({
  product_id: z.string().trim().min(1, "A product is required."),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1.").max(99999, "Quantity is too high."),
});

export const CartLinesSchema = z.array(CartLineSchema);

export const CartRecordSchema = z.preprocess(
  normalizeCartRecord,
  z.object({
    id: z.string().trim().min(1),
    user_id: z.string().trim().min(1),
    items: z.array(CartLineSchema).default([]),
    created_at: z.string().optional(),
  }),
);

export type CartLine = z.infer<typeof CartLineSchema>;
export type CartRecord = z.infer<typeof CartRecordSchema>;
export type CartDetail = CartLine & { product: Product };
export type CartOwner = string;
