import "server-only";
import { auth, db } from "@/MainApp/server";
import type { Order, Product, Review } from "../../shared/types";

export async function getProductReviewContext(productId: string): Promise<{ reviews: Review[]; eligibleOrderId: string | null; ownReview: Review | null }> {
  const user = await auth.getCurrentUser();
  const [allReviews, allOrders] = await Promise.all([
    db.getAll<Review>("ecom_reviews"),
    user ? db.getAll<Order>("ecom_orders") : Promise.resolve([] as Order[]),
  ]);
  const reviews = allReviews.filter(review => review.product_id === productId && (review.visible !== false || review.user_id === user?.id));
  const ownReview = user ? reviews.find(review => review.user_id === user.id) ?? null : null;
  const eligibleOrder = user ? allOrders.find(order => order.user_id === user.id && order.status === "delivered" && order.items?.some(item => item.product_id === productId)) : undefined;
  return { reviews, eligibleOrderId: eligibleOrder?.id ?? null, ownReview };
}

export async function getCustomerReviews(): Promise<Review[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) return [];
  const rows = await db.getAll<Review>("ecom_reviews");
  return rows
    .filter(review => review && review.user_id === user.id && typeof review.id === "string")
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

export async function getAdminReviews(): Promise<{ reviews: Review[]; products: Product[] }> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can view customer reviews.");
  const [reviews, products] = await Promise.all([
    db.getAll<Review>("ecom_reviews"),
    db.getAll<Product>("ecom_products"),
  ]);
  return {
    reviews: reviews.filter(review => review && typeof review.id === "string").sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "")),
    products: products.filter(product => product && typeof product.id === "string"),
  };
}
