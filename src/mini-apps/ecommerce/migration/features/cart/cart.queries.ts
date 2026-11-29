import "server-only";
import { db } from "@/MainApp/server";
import type { CartLine, CartRecord, Product } from "../../shared/types";
import type { CartDetail } from "./cart.types";
import { getCartIdentity } from "./cart-owner";

export async function getCartLines(): Promise<CartLine[]> {
  const identity = await getCartIdentity();
  if (!identity.ownerId) return [];
  const rows = await db.getAll<CartRecord>("ecom_carts");
  const visibleCarts = rows.filter(row => row.user_id === identity.ownerId || (identity.userId && identity.guestOwnerId && row.user_id === identity.guestOwnerId));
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
  const lines = await getCartLines();
  if (!lines.length) return [];
  const products = await db.getAll<Product>("ecom_products");
  return lines.flatMap(line => {
    const product = products.find(item => item.id === line.product_id && item.active);
    return product ? [{ ...line, product }] : [];
  });
}
