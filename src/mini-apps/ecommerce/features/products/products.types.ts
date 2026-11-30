import { z } from "zod";

function normalizeImages(value: unknown): unknown {
  if (value === undefined || value === null) return [];
  if (typeof value !== "string") return value;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeBoolean(value: unknown, fallback: boolean): unknown {
  if (value === undefined || value === null) return fallback;
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}

function normalizeProductRow(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const row = value as Record<string, unknown>;
  const rawId = row.id ?? row.$id ?? row._id;
  const rawCreatedAt = row.created_at ?? row.$createdAt ?? row.createdAt;
  return {
    ...row,
    id: rawId === undefined || rawId === null ? undefined : String(rawId),
    created_at: rawCreatedAt instanceof Date ? rawCreatedAt.toISOString() : rawCreatedAt,
    ...(row.discount_percent === undefined && row.discount !== undefined
      ? { discount_percent: row.discount }
      : {}),
    description: row.description ?? "",
    category: row.category ?? "General",
    image: row.image ?? undefined,
    images: normalizeImages(row.images),
    active: normalizeBoolean(row.active, true),
    featured: normalizeBoolean(row.featured, false),
  };
}

function normalizeProductInput(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const row = value as Record<string, unknown>;
  return {
    ...row,
    ...(row.discount_percent === undefined && row.discount !== undefined
      ? { discount_percent: row.discount }
      : {}),
    ...(row.images !== undefined ? { images: normalizeImages(row.images) } : {}),
    ...(row.description === null ? { description: "" } : {}),
    ...(row.category === null ? { category: "General" } : {}),
    ...(row.image === null ? { image: undefined } : {}),
  };
}

function rejectBlankNumber(value: unknown): unknown {
  return typeof value === "string" && !value.trim() ? Number.NaN : value;
}

const productFields = {
  name: z.string().trim().min(2, "Product name must have at least 2 characters."),
  slug: z.string().trim().min(1).optional(),
  description: z.string().trim().default(""),
  category: z.string().trim().min(1).default("General"),
  price: z.preprocess(rejectBlankNumber, z.coerce.number().finite("Enter a valid product price.").nonnegative("Price cannot be negative.")),
  compare_at_price: z.coerce.number().finite().nonnegative().nullable().optional(),
  discount_percent: z.preprocess(rejectBlankNumber, z.coerce.number().int().min(0, "Discount cannot be negative.").max(90, "Discount cannot be above 90%.").default(0)),
  image: z.string().trim().optional(),
  images: z.preprocess(normalizeImages, z.array(z.string().trim()).default([])),
  stock: z.preprocess(rejectBlankNumber, z.coerce.number().int().nonnegative("Stock must be a whole number of zero or more.").default(0)),
  active: z.preprocess(value => normalizeBoolean(value, true), z.boolean().default(true)),
  featured: z.preprocess(value => normalizeBoolean(value, false), z.boolean().default(false)),
};

export const ProductSchema = z.preprocess(
  normalizeProductRow,
  z.object({
    id: z.string().trim().min(1, "Product ID is required."),
    ...productFields,
    created_at: z.string().optional(),
  }),
);

const ProductInputObjectSchema = z.object(productFields);
export const ProductInputSchema = z.preprocess(normalizeProductInput, ProductInputObjectSchema);
const ProductUpdateObjectSchema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
  category: z.string().trim().min(1).optional(),
  price: z.preprocess(rejectBlankNumber, z.coerce.number().finite().nonnegative()).optional(),
  compare_at_price: z.coerce.number().finite().nonnegative().nullable().optional(),
  discount_percent: z.preprocess(rejectBlankNumber, z.coerce.number().int().min(0).max(90)).optional(),
  image: z.string().trim().optional(),
  images: z.preprocess(normalizeImages, z.array(z.string().trim())).optional(),
  stock: z.preprocess(rejectBlankNumber, z.coerce.number().int().nonnegative()).optional(),
  active: z.preprocess(value => normalizeBoolean(value, true), z.boolean()).optional(),
  featured: z.preprocess(value => normalizeBoolean(value, false), z.boolean()).optional(),
});
export const ProductUpdateSchema = z.preprocess(normalizeProductInput, ProductUpdateObjectSchema);

export type Product = z.infer<typeof ProductSchema>;
export type ProductInput = z.infer<typeof ProductInputSchema>;
export type ProductWriteValue = z.infer<typeof ProductUpdateSchema>;
export type ProductRecord = Product;
export type ProductFormValue = {
  name: string;
  description: string;
  category: string;
  price: string;
  discount: string;
  stock: string;
  image: string;
  images: string[];
};
