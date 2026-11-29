import "server-only";
import { auth, db } from "@/MainApp/server";
import type { CartLine, CartRecord, Product } from "../../shared/types";

export type CartDetail = CartLine & { product: Product };

export async function getCartLines(userId: string): Promise<CartLine[]> {
  const user = await auth.getCurrentUser();
  if (userId !== "guest" && (!user || user.id !== userId)) {
    throw new Error("You can only access your own cart.");
  }

  const rows = await db.getAll<CartRecord>("ecom_carts");
  const quantities = new Map<string, number>();
  for (const cart of rows.filter((row) => row.user_id === userId)) {
    for (const item of cart.items ?? []) {
      if (!item || typeof item.product_id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
      quantities.set(item.product_id, Math.max(quantities.get(item.product_id) ?? 0, item.quantity));
    }
  }
  return Array.from(quantities, ([product_id, quantity]) => ({ product_id, quantity }));
}

export async function getCartDetails(userId: string): Promise<CartDetail[]> {
  const [lines, products] = await Promise.all([
    getCartLines(userId),
    db.getAll<Product>("ecom_products"),
  ]);
  return lines.flatMap((line) => {
    const product = products.find((item) => item.id === line.product_id && item.active);
    return product ? [{ ...line, product }] : [];
  });
}
