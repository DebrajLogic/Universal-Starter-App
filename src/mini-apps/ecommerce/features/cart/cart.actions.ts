"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { CartLine, CartRecord } from "../../data/types";

export async function saveCart(userId: string, items: CartLine[]): Promise<void> {
  const user = await auth.getCurrentUser();
  if (userId !== "guest" && (!user || user.id !== userId)) throw new Error("You can only save your own cart.");
  const cleanItems = items.filter((item) => typeof item.product_id === "string" && Number.isInteger(item.quantity) && item.quantity > 0);
  const carts = await db.getAll<CartRecord>("ecom_carts");
  const matching = carts.filter((cart) => cart.user_id === userId);
  const [primary, ...duplicates] = matching;
  if (primary) await db.update("ecom_carts", primary.id, { items: cleanItems });
  else await db.insert("ecom_carts", { user_id: userId, items: cleanItems });
  for (const duplicate of duplicates) await db.remove("ecom_carts", duplicate.id);
  revalidatePath("/ecommerce/cart");
}

export async function reduceProductStock(id: string, quantity: number) {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) throw new Error("Sign in to continue.");
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Invalid product quantity.");
  const product = await db.getById<{ id: string; name: string; stock: number; active: boolean }>("ecom_products", id);
  if (!product || !product.active) throw new Error("This product is no longer available.");
  if (product.stock < quantity) throw new Error(product.name + " does not have enough stock.");
  const updated = await db.update("ecom_products", id, { stock: product.stock - quantity });
  revalidatePath("/ecommerce");
  return updated;
}
