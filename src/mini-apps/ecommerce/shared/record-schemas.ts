// SA-ECOM-SHARED-RECORD-SCHEMAS
// Validate product and cart rows at the shared database boundary so features
// can read the same records without importing each other's private code.

import { z } from "zod";

// ============================================================================
// CART RECORDS
// ============================================================================

function normalizeCartRecord(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const row = value as Record<string, unknown>;
  const rawId = row.id ?? row.$id ?? row._id;
  const rawCreatedAt = row.created_at ?? row.$createdAt ?? row.createdAt;
  let items = row.items;

  if (items === undefined || items === null) items = [];

  if (typeof items === "string") {
    try {
      items = JSON.parse(items) as unknown;
    } catch {
      items = [];
    }
  }

  return {
    ...row,
    id: rawId === undefined || rawId === null ? undefined : String(rawId),
    user_id: row.user_id ?? row.owner_id,
    created_at:
      rawCreatedAt instanceof Date
        ? rawCreatedAt.toISOString()
        : rawCreatedAt,
    items,
  };
}

export const CartLineSchema = z.object({
  product_id: z.string().trim().min(1, "A product is required."),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "Quantity must be at least 1.")
    .max(99999, "Quantity is too high."),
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

// ============================================================================
// PRODUCT RECORDS
// ============================================================================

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

function rejectBlankNumber(value: unknown): unknown {
  return typeof value === "string" && !value.trim()
    ? Number.NaN
    : value;
}

const productFields = {
  name: z.string().trim().min(2, "Product name must have at least 2 characters."),
  slug: z.string().trim().min(1).optional(),
  description: z.string().trim().default(""),
  category: z.string().trim().min(1).default("General"),
  price: z.preprocess(
    rejectBlankNumber,
    z.coerce
      .number()
      .finite("Enter a valid product price.")
      .nonnegative("Price cannot be negative."),
  ),
  compare_at_price: z.coerce.number().finite().nonnegative().nullable().optional(),
  discount_percent: z.preprocess(
    rejectBlankNumber,
    z.coerce
      .number()
      .int()
      .min(0, "Discount cannot be negative.")
      .max(90, "Discount cannot be above 90%.")
      .default(0),
  ),
  image: z.string().trim().optional(),
  images: z.preprocess(normalizeImages, z.array(z.string().trim()).default([])),
  stock: z.preprocess(
    rejectBlankNumber,
    z.coerce
      .number()
      .int()
      .nonnegative("Stock must be a whole number of zero or more.")
      .default(0),
  ),
  active: z.preprocess(
    (value) => normalizeBoolean(value, true),
    z.boolean().default(true),
  ),
  featured: z.preprocess(
    (value) => normalizeBoolean(value, false),
    z.boolean().default(false),
  ),
};

export const ProductSchema = z.preprocess(
  normalizeProductRow,
  z.object({
    id: z.string().trim().min(1, "Product ID is required."),
    ...productFields,
    created_at: z.string().optional(),
  }),
);


// ============================================================================
// ORDER RECORDS
// ============================================================================

function normalizeOrderRow(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const row = value as Record<string, unknown>;
  const rawId = row.id ?? row.$id ?? row._id;
  const rawCreatedAt = row.created_at ?? row.$createdAt ?? row.createdAt;
  let items = row.items;

  if (items === undefined || items === null) items = [];

  if (typeof items === "string") {
    try {
      items = JSON.parse(items) as unknown;
    } catch {
      items = [];
    }
  }

  return {
    ...row,
    id: rawId === undefined || rawId === null ? undefined : String(rawId),
    created_at:
      rawCreatedAt instanceof Date
        ? rawCreatedAt.toISOString()
        : rawCreatedAt,
    items,
  };
}

export const OrderStatusSchema = z.enum([
  "placed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);

export const OrderItemSchema = z.object({
  product_id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  price: z.coerce.number().finite().nonnegative(),
  quantity: z.coerce.number().int().min(1),
  image: z.string().optional(),
  category: z.string().optional(),
});

export const OrderSchema = z.preprocess(
  normalizeOrderRow,
  z.object({
    id: z.string().trim().min(1),
    user_id: z.string().trim().min(1),
    customer_name: z.string().trim().default(""),
    customer_email: z.string().trim().default(""),
    items: z.array(OrderItemSchema).default([]),
    subtotal: z.coerce.number().finite().nonnegative(),
    shipping: z.coerce.number().finite().nonnegative().default(0),
    total: z.coerce.number().finite().nonnegative(),
    status: OrderStatusSchema,
    address: z.string().trim().default(""),
    created_at: z.string().optional(),
  }),
);

// ============================================================================
// REVIEW RECORDS
// ============================================================================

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

export const ReviewSchema = z.preprocess(
  normalizeReviewRow,
  z.object({
    id: z.string().trim().min(1),
    product_id: z.string().trim().min(1),
    user_id: z.string().trim().min(1),
    order_id: z.string().trim().min(1),
    customer_name: z.string().trim().min(1),
    rating: ratingSchema,
    body: bodySchema,
    visible: z.boolean().default(true),
    verified_purchase: z.boolean().default(false),
    created_at: z.string().optional(),
  }),
);
