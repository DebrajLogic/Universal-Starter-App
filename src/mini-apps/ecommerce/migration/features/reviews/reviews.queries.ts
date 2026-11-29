import "server-only";
import { auth, db } from "@/MainApp/server";
import type { Order, Review } from "../../shared/types";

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
