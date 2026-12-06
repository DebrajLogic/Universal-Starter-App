import "server-only";
import { db } from "@/MainApp/server";
import type { Product } from "../../shared/types";
import { ProductSchema } from "../../shared/record-schemas";
import type { CartDetail } from "./cart.types";
import { CartLineSchema, CartRecordSchema } from "./cart.types";
import { getCartIdentity } from "../../shared/cart-owner";

export async function getCartLines() {
  const identity = await getCartIdentity();
  if (!identity.ownerId) return [];
  const rawRows = await db.getAll<unknown>("ecom_carts");
  const rows = rawRows.flatMap(row => {
    const parsed = CartRecordSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const visibleCarts = rows.filter(row => row.user_id === identity.ownerId || (identity.userId && identity.guestOwnerId && row.user_id === identity.guestOwnerId));
  const quantities = new Map<string, number>();
  for (const cart of visibleCarts) {
    for (const item of cart.items) {
      const parsed = CartLineSchema.safeParse(item);
      if (!parsed.success) continue;
      quantities.set(parsed.data.product_id, Math.max(quantities.get(parsed.data.product_id) ?? 0, parsed.data.quantity));
    }
  }
  return Array.from(quantities, ([product_id, quantity]) => ({ product_id, quantity }));
}

export async function getCartDetails(): Promise<CartDetail[]> {
  const lines = await getCartLines();
  if (!lines.length) return [];
  const rawProducts = await db.getAll<unknown>("ecom_products");
  const products: Product[] = rawProducts.flatMap(row => {
    const parsed = ProductSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  return lines.flatMap(line => {
    const product = products.find(item => item.id === line.product_id && item.active);
    return product ? [{ ...line, product }] : [];
  });
}
