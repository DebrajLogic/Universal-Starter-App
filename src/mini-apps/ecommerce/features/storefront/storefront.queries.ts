import "server-only";

import { auth, db } from "@/MainApp/server";
import type { Review } from "../../shared/types";

// Return only the public signals needed by the storefront.
// Do not send full order records or customer details to the browser.
export async function getStorefrontSignals(): Promise<{
  bestSellerUnits: Record<string, number>;
  purchasedProductIds: string[];
  reviews: Review[];
}> {
  const user = await auth.getCurrentUser();
  const [orders, reviewRows] = await Promise.all([
    db.getAll<{
      id: string;
      user_id: string;
      status: string;
      items: Array<{ product_id: string; quantity: number }>;
    }>("ecom_orders"),
    db.getAll<Review>("ecom_reviews"),
  ]);

  const sold = new Map<string, number>();
  for (const order of orders) {
    if (order.status !== "delivered") continue;
    for (const item of order.items ?? []) {
      if (!item?.product_id || !Number.isFinite(item.quantity)) continue;
      sold.set(item.product_id, (sold.get(item.product_id) ?? 0) + item.quantity);
    }
  }

  const purchasedProductIds = user
    ? Array.from(new Set(
        orders
          .filter((order) => order.user_id === user.id && order.status !== "cancelled")
          .flatMap((order) => (order.items ?? []).map((item) => item.product_id))
          .filter(Boolean),
      ))
    : [];

  return {
    bestSellerUnits: Object.fromEntries(sold),
    purchasedProductIds,
    reviews: reviewRows.filter((review) => review.visible !== false),
  };
}
