import "server-only";
import { auth, db } from "@/MainApp/server";
import type { CartLine, CartRecord } from "../../data/types";

export async function getCart(userId: string): Promise<CartLine[]> {
  const user = await auth.getCurrentUser();
  if (userId !== "guest" && (!user || user.id !== userId)) throw new Error("You can only access your own cart.");
  const carts = await db.getAll<CartRecord>("ecom_carts");
  const quantities = new Map<string, number>();
  for (const cart of carts.filter((item) => item.user_id === userId)) {
    for (const item of cart.items ?? []) {
      if (!item || typeof item.product_id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
      quantities.set(item.product_id, Math.max(quantities.get(item.product_id) ?? 0, item.quantity));
    }
  }
  return Array.from(quantities, ([product_id, quantity]) => ({ product_id, quantity }));
}
