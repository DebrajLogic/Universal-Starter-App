import "server-only";
import { auth, db } from "@/MainApp/server";
import { ProductSchema, OrderSchema } from "../../shared/record-schemas";
import type { Product, OrderRecord } from "../../shared/types";

import { ReviewSchema } from "../../shared/record-schemas";
import type { Review } from "../../shared/types";

function normalizeReviews(rows: unknown[]): Review[] {
  return rows.flatMap(row => {
    const parsed = ReviewSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}
function normalizeOrders(rows: unknown[]): OrderRecord[] {
  return rows.flatMap(row => {
    const parsed = OrderSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}
function normalizeProducts(rows: unknown[]): Product[] {
  return rows.flatMap(row => {
    const parsed = ProductSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function getProductReviewContext(productId: string): Promise<{ reviews: Review[]; eligibleOrderId: string | null; ownReview: Review | null }> {
  const user = await auth.getCurrentUser();
  const [rawReviews, rawOrders] = await Promise.all([
    db.getAll<unknown>("ecom_reviews"),
    user ? db.getAll<unknown>("ecom_orders") : Promise.resolve([] as unknown[]),
  ]);
  const allReviews = normalizeReviews(rawReviews);
  const allOrders = normalizeOrders(rawOrders);
  const reviews = allReviews.filter(review => review.product_id === productId && (review.visible !== false || review.user_id === user?.id));
  const ownReview = user ? reviews.find(review => review.user_id === user.id) ?? null : null;
  const eligibleOrder = user ? allOrders.find(order => order.user_id === user.id && order.status === "delivered" && order.items.some(item => item.product_id === productId)) : undefined;
  return { reviews, eligibleOrderId: eligibleOrder?.id ?? null, ownReview };
}

export async function getCustomerReviews(): Promise<Review[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) return [];
  const rows = await db.getAll<unknown>("ecom_reviews");
  return normalizeReviews(rows).filter(review => review.user_id === user.id)
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

export async function getAdminReviews(): Promise<{ reviews: Review[]; products: Product[] }> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can view customer reviews.");
  const [rawReviews, rawProducts] = await Promise.all([
    db.getAll<unknown>("ecom_reviews"),
    db.getAll<unknown>("ecom_products"),
  ]);
  return {
    reviews: normalizeReviews(rawReviews).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "")),
    products: normalizeProducts(rawProducts),
  };
}
