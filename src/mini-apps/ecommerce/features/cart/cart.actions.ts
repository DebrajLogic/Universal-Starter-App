"use server";
import { db } from "@/MainApp/server";
import type { CartLine, CartRecord } from "../../shared/types";
import { CartLinesSchema, CartRecordSchema } from "./cart.types";
import { getCartIdentity } from "./cart-owner";

export async function saveCart(items: CartLine[]): Promise<void> {
  const identity = await getCartIdentity(true);
  const ownerId = identity.ownerId;
  if (!ownerId) throw new Error("Your cart session could not be started. Refresh the page and try again.");

  const parsedItems = CartLinesSchema.safeParse(items);
  if (!parsedItems.success) {
    throw new Error(parsedItems.error.issues[0]?.message || "Your cart contains an invalid item.");
  }
  const cleanItems = parsedItems.data;
  const rawCarts = await db.getAll<unknown>("ecom_carts");
  const carts: CartRecord[] = rawCarts.flatMap(row => {
    const parsed = CartRecordSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });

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
