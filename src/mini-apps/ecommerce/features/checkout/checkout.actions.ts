"use server";

// SA-ECOM-CHECKOUT-ACTION
// Reserve stock and save the order together, so two buyers cannot claim
// the same final item and a failed order never leaves stock half-changed.

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import { notifications } from "@/MainApp";
import { auth, db } from "@/MainApp/server";
import type { DbAtomicOperation } from "@/MainApp";
import type { CartLine, CartRecord, Product } from "../../shared/types";
import { CartRecordSchema, ProductSchema } from "../../shared/record-schemas";

import type { OrderItem, OrderRecord } from "../../shared/types";
import type { CheckoutDeliveryDetails } from "./checkout.types";
import { CheckoutInputSchema } from "./checkout.types";
import { getCartIdentity } from "../../shared/cart-owner";

// ============================================================================
// CHECKOUT
// ============================================================================

export async function placeEcommerceOrder(
  details: CheckoutDeliveryDetails,
  cartLines: Array<CartLine & { expectedPrice: number }>,
): Promise<
  | { id: string }
  | {
      unavailableItems: Array<{
        productId: string;
        reason: string;
        availableStock: number | null;
      }>;
    }
> {
  const user = await auth.getCurrentUser();

  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in before placing an order.");
  }

  const parsedCheckout = CheckoutInputSchema.safeParse({
    name: details?.name,
    email: user.email,
    phone: details?.phone,
    address: details?.address,
    city: details?.city,
    pincode: details?.postal,
    cartLines,
  });

  if (!parsedCheckout.success) {
    throw new Error(
      parsedCheckout.error.issues[0]?.message ||
        "Check your delivery details and try again.",
    );
  }

  const {
    name,
    phone,
    address: street,
    city,
    pincode: postal,
    cartLines: validatedLines,
  } = parsedCheckout.data;
  const identity = await getCartIdentity();

  const [rawCartRows, rawProducts] = await Promise.all([
    db.getAll<unknown>("ecom_carts"),
    db.getAll<unknown>("ecom_products"),
  ]);

  const cartRows: CartRecord[] = rawCartRows.flatMap((row) => {
    const parsed = CartRecordSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const products: Product[] = rawProducts.flatMap((row) => {
    const parsed = ProductSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });

  const ownedCarts = cartRows.filter(
    (cart) =>
      cart.user_id === user.id ||
      (identity.guestOwnerId &&
        cart.user_id === identity.guestOwnerId),
  );

  const quantities = new Map<string, number>();

  for (const line of validatedLines) {
    const nextQuantity =
      (quantities.get(line.product_id) ?? 0) + line.quantity;

    if (nextQuantity > 99999) {
      throw new Error("The quantity for an item is too high.");
    }

    quantities.set(line.product_id, nextQuantity);
  }

  if (!quantities.size) throw new Error("Your bag is empty.");

  const orderItems: OrderItem[] = [];
  const stockUpdates: Array<{ productId: string; quantity: number }> = [];
  const unavailableItems: Array<{
    productId: string;
    reason: string;
    availableStock: number | null;
  }> = [];

  for (const [productId, quantity] of quantities) {
    const product = products.find(
      (item) => item.id === productId && item.active,
    );

    if (!product) {
      unavailableItems.push({
        productId,
        reason: "This product is no longer available.",
        availableStock: null,
      });
      continue;
    }

    if (!Number.isInteger(product.stock) || product.stock < quantity) {
      unavailableItems.push({
        productId,
        reason:
          product.stock > 0
            ? `Only ${product.stock} left. Remove this item or update your bag.`
            : "This product is out of stock.",
        availableStock: Number.isInteger(product.stock)
          ? product.stock
          : 0,
      });
      continue;
    }

    const price = Number(product.price);

    if (!Number.isFinite(price) || price <= 0) {
      unavailableItems.push({
        productId,
        reason: "This product has an invalid price and cannot be ordered.",
        availableStock: product.stock,
      });
      continue;
    }

    orderItems.push({
      product_id: product.id,
      name: product.name,
      price,
      quantity,
      image: product.images?.[0] || product.image,
      category: product.category,
    });
    stockUpdates.push({ productId, quantity });
  }

  if (unavailableItems.length) return { unavailableItems };

  const subtotal = orderItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const shipping = subtotal === 0 || subtotal >= 3000 ? 0 : 99;
  const orderId = randomUUID();

  const orderRecord: OrderRecord = {
    id: orderId,
    user_id: user.id,
    customer_name: name,
    customer_email: user.email,
    items: orderItems,
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: "placed",
    address: [street, city, postal].join(", "),
    created_at: new Date().toISOString(),
  };

  // The adapter commits all stock changes, the order, and cart removal
  // together. Providers without this safety feature stop before any write.
  const operations: DbAtomicOperation[] = [
    ...stockUpdates.map((item) => ({
      kind: "decrement" as const,
      collection: "ecom_products",
      id: item.productId,
      field: "stock",
      amount: item.quantity,
      minimum: 0,
    })),
    {
      kind: "insert",
      collection: "ecom_orders",
      record: orderRecord,
    },
    ...ownedCarts.map((cart) => ({
      kind: "delete" as const,
      collection: "ecom_carts",
      id: cart.id,
    })),
  ];

  if (!db.runAtomic) {
    throw new Error(
      "This database provider cannot safely complete checkout yet. " +
        "No stock or order records were changed.",
    );
  }

  await db.runAtomic(operations);

  await notifications
    .create({
      user_id: user.id,
      title: "Order placed",
      product_name: orderItems[0]?.name,
      product_image: orderItems[0]?.image,
      order_id: orderId,
      message:
        orderItems.length > 1
          ? orderItems[0].name +
            " and " +
            (orderItems.length - 1) +
            " more item(s) are in your order."
          : (orderItems[0]?.name || "Your item") +
            " is in your order.",
      href: "/ecommerce/orders",
    })
    .catch(() => undefined);

  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/cart");
  revalidatePath("/ecommerce/checkout");
  revalidatePath("/ecommerce/orders");

  return { id: orderId };
}
