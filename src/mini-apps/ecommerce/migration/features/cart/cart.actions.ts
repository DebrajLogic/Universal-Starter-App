"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/MainApp/server";
import type { CartLine, CartRecord } from "../../shared/types";
import { getCartIdentity } from "./cart-owner";

export async function saveCart(items: CartLine[]): Promise<void> {
  // Resolve the owner on the server. Never trust a client-supplied user ID:
  // a page opened as a guest can stay mounted after the user signs in.
  const identity = await getCartIdentity(true);
  const ownerId = identity.ownerId;
  if (!ownerId) throw new Error("Your cart session could not be started. Refresh the page and try again.");
  const cleanItems = items.filter(item => typeof item.product_id === "string" && Number.isInteger(item.quantity) && item.quantity > 0);
  for (const item of cleanItems) {
    // Read the exact Appwrite row instead of scanning the full product table.
    // The database adapter maps Appwrite's row ID to the shared record "id".
    const product = await db.getById<{ id: string; stock: number; active: boolean }>("ecom_products", item.product_id);
    if (!product || product.active !== true) {
      throw new Error("A product in your bag is no longer available. Remove it and add it again.");
    }
    if (!Number.isFinite(Number(product.stock)) || item.quantity > Number(product.stock)) {
      throw new Error(`Only ${Math.max(0, Number(product.stock) || 0)} of this item are available. Update the quantity and try again.`);
    }
  }
  const carts = await db.getAll<CartRecord>("ecom_carts");
  // When a guest signs in, fold the guest cart into the signed-in cart.
  const matching = carts.filter(cart => cart.user_id === ownerId || (identity.userId && identity.guestOwnerId && cart.user_id === identity.guestOwnerId));
  const primary = matching.find(cart => cart.user_id === ownerId) ?? matching[0];
  const duplicates = matching.filter(cart => cart.id !== primary?.id);
  if (primary) await db.update("ecom_carts", primary.id, { user_id: ownerId, items: cleanItems });
  else await db.insert("ecom_carts", { user_id: ownerId, items: cleanItems });
  for (const duplicate of duplicates) await db.remove("ecom_carts", duplicate.id);
  revalidatePath("/ecommerce/cart");
}
