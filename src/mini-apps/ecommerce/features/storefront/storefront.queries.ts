import "server-only";

import { auth, db } from "@/MainApp/server";
import { OrderSchema } from "../orders/orders.types";
import type { Review } from "../../shared/types";
import { ReviewSchema } from "../reviews/reviews.types";

// Return only the public signals needed by the storefront.
// Do not send full order records or customer details to the browser.
export async function getStorefrontSignals(): Promise<{
  bestSellerUnits: Record<string, number>;
  purchasedProductIds: string[];
  reviews: Review[];
}> {
  const user = await auth.getCurrentUser();
  const [rawOrders, rawReviews] = await Promise.all([
    db.getAll<unknown>("ecom_orders"),
    db.getAll<unknown>("ecom_reviews"),
  ]);
  const orders = rawOrders.flatMap(row => {
    const parsed = OrderSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const reviewRows = rawReviews.flatMap(row => {
    const parsed = ReviewSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });

  const sold = new Map<string, number>();
  for (const order of orders) {
    if (order.status !== "delivered") continue;
    for (const item of order.items) {
      sold.set(item.product_id, (sold.get(item.product_id) ?? 0) + item.quantity);
    }
  }

  const purchasedProductIds = user
    ? Array.from(new Set(
        orders
          .filter(order => order.user_id === user.id && order.status !== "cancelled")
          .flatMap(order => order.items.map(item => item.product_id))
          .filter(Boolean),
      ))
    : [];

  return {
    bestSellerUnits: Object.fromEntries(sold),
    purchasedProductIds,
    reviews: reviewRows.filter(review => review.visible !== false),
  };
}
