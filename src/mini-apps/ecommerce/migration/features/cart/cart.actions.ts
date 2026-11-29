"use server";
import { db } from "@/MainApp/server";
import type { CartLine, CartRecord } from "../../shared/types";
import { getCartIdentity } from "./cart-owner";

export async function saveCart(items: CartLine[]): Promise<void> {
  // Resolve the owner on the server. Never trust a client-supplied user ID:
  // a page opened as a guest can stay mounted after the user signs in.
  const identity = await getCartIdentity(true);
  const ownerId = identity.ownerId;
  if (!ownerId) throw new Error("Your cart session could not be started. Refresh the page and try again.");
  const cleanItems = (Array.isArray(items) ? items : []).filter(item => item && typeof item.product_id === "string" && item.product_id.length > 0 && item.product_id.length <= 36 && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99999);
  // Cart edits are local-first. Do not read product rows or validate stock here;
  // checkout is the single authoritative stock and price check.
  const carts = await db.getAll<CartRecord>("ecom_carts");
  // When a guest signs in, fold the guest cart into the signed-in cart.
  const matching = carts.filter(cart => cart.user_id === ownerId || (identity.userId && identity.guestOwnerId && cart.user_id === identity.guestOwnerId));
  const primary = matching.find(cart => cart.user_id === ownerId) ?? matching[0];
  const duplicates = matching.filter(cart => cart.id !== primary?.id);
  if (cleanItems.length === 0) {
    for (const cart of matching) await db.remove("ecom_carts", cart.id);
    return;
  }
  if (primary) await db.update("ecom_carts", primary.id, { user_id: ownerId, items: cleanItems });
  else await db.insert("ecom_carts", { user_id: ownerId, items: cleanItems });
  for (const duplicate of duplicates) await db.remove("ecom_carts", duplicate.id);
}
