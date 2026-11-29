import "server-only";
import { auth, db } from "@/MainApp/server";
import type { CartLine, CartRecord, Product } from "../../shared/types";
import type { CartDetail } from "./cart.types";

export async function getCartLines(): Promise<CartLine[]> {
  const user = await auth.getCurrentUser();
  const ownerId = user?.id ?? "guest";
  const rows = await db.getAll<CartRecord>("ecom_carts");
  const visibleCarts = rows.filter(row => row.user_id === ownerId || (user && row.user_id === "guest"));
  const quantities = new Map<string, number>();
  for (const cart of visibleCarts) {
    for (const item of cart.items ?? []) {
      if (!item || typeof item.product_id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
      quantities.set(item.product_id, Math.max(quantities.get(item.product_id) ?? 0, item.quantity));
    }
  }
  return Array.from(quantities, ([product_id, quantity]) => ({ product_id, quantity }));
}

export async function getCartDetails(): Promise<CartDetail[]> {
  const [lines, products] = await Promise.all([
    getCartLines(),
    db.getAll<Product>("ecom_products"),
  ]);
  return lines.flatMap(line => {
    const product = products.find(item => item.id === line.product_id && item.active);
    return product ? [{ ...line, product }] : [];
  });
}
