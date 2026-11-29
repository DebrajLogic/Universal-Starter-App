"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { CartLine, CartRecord } from "../../shared/types";

export async function saveCart(userId: string, items: CartLine[]): Promise<void> {
  const user = await auth.getCurrentUser();
  if (userId !== "guest" && (!user || user.id !== userId)) throw new Error("You can only save your own cart.");
  const cleanItems = items.filter(item => typeof item.product_id === "string" && Number.isInteger(item.quantity) && item.quantity > 0);
  const products = await db.getAll<{ id: string; stock: number; active: boolean }>("ecom_products");
  for (const item of cleanItems) {
    const product = products.find(candidate => candidate.id === item.product_id && candidate.active);
    if (!product || item.quantity > product.stock) throw new Error("One or more items are no longer available in that quantity.");
  }
  const carts = await db.getAll<CartRecord>("ecom_carts");
  const matching = carts.filter(cart => cart.user_id === userId);
  const [primary, ...duplicates] = matching;
  if (primary) await db.update("ecom_carts", primary.id, { items: cleanItems });
  else await db.insert("ecom_carts", { user_id: userId, items: cleanItems });
  for (const duplicate of duplicates) await db.remove("ecom_carts", duplicate.id);
  revalidatePath("/ecommerce/cart");
}
