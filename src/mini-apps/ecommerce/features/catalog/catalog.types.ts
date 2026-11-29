import { z } from "zod";
import type { Product } from "../../shared/types";

export type CatalogSort = "featured" | "newest" | "price-low" | "price-high" | "name";
export type CatalogFilters = { query: string; category: string; sort: CatalogSort };
export type CatalogProduct = Product;

function normalizeCatalogRow(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const row = value as Record<string, unknown>;
  const rawId = row.id ?? row.$id ?? row._id;
  const createdAt = row.created_at ?? row.$createdAt ?? row.createdAt;
  return {
    ...row,
    id: rawId == null ? undefined : String(rawId),
    created_at: createdAt instanceof Date ? createdAt.toISOString() : createdAt,
  };
}

export const ProductCategorySchema = z.preprocess(
  normalizeCatalogRow,
  z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
  }),
);

export const EcommercePromptSchema = z.preprocess(
  normalizeCatalogRow,
  z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    body: z.string().trim().min(1),
    created_at: z.string().optional(),
  }),
);

export type ProductCategory = z.infer<typeof ProductCategorySchema>;
export type EcommercePrompt = z.infer<typeof EcommercePromptSchema>;
