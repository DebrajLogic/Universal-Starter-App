"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { notifications } from "@/shared/notifications";
import type { CartLine, CartRecord, Product } from "../../shared/types";
import { CartRecordSchema } from "../cart/cart.types";
import { ProductSchema } from "../products/products.types";
import type { OrderItem, OrderRecord } from "../orders/orders.types";
import type { CheckoutDeliveryDetails } from "./checkout.types";
import { CheckoutInputSchema } from "./checkout.types";
import { getCartIdentity } from "../cart/cart-owner";

export async function placeEcommerceOrder(details: CheckoutDeliveryDetails, cartLines: Array<CartLine & { expectedPrice: number }>): Promise<{ id: string } | { unavailableItems: Array<{ productId: string; reason: string; availableStock: number | null }> }> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) throw new Error("Sign in before placing an order.");

  const parsedCheckout = CheckoutInputSchema.safeParse({
    name: details?.name,
    email: user.email,
    phone: details?.phone,
    address: details?.address,
    city: details?.city,
    pincode: details?.postal,
    cartLines,
  });
  if (!parsedCheckout.success) throw new Error(parsedCheckout.error.issues[0]?.message || "Check your delivery details and try again.");

  const { name, phone, address: street, city, pincode: postal, cartLines: validatedLines } = parsedCheckout.data;
  const identity = await getCartIdentity();
  const [rawCartRows, rawProducts] = await Promise.all([
    db.getAll<unknown>("ecom_carts"),
    db.getAll<unknown>("ecom_products"),
  ]);
  const cartRows: CartRecord[] = rawCartRows.flatMap(row => {
    const parsed = CartRecordSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
  const products: Product[] = rawProducts.flatMap(row => {
    const parsed = ProductSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });

  const ownedCarts = cartRows.filter(cart => cart.user_id === user.id || (identity.guestOwnerId && cart.user_id === identity.guestOwnerId));
  const quantities = new Map<string, number>();
  for (const line of validatedLines) {
    const nextQuantity = (quantities.get(line.product_id) ?? 0) + line.quantity;
    if (nextQuantity > 99999) throw new Error("The quantity for an item is too high.");
    quantities.set(line.product_id, nextQuantity);
  }
  if (!quantities.size) throw new Error("Your bag is empty.");

  const orderItems: OrderItem[] = [];
  const stockUpdates: Array<{ product: Product; nextStock: number }> = [];
  const unavailableItems: Array<{ productId: string; reason: string; availableStock: number | null }> = [];
  for (const [productId, quantity] of quantities) {
    const product = products.find(item => item.id === productId && item.active);
    if (!product) {
      unavailableItems.push({ productId, reason: "This product is no longer available.", availableStock: null });
      continue;
    }
    if (!Number.isInteger(product.stock) || product.stock < quantity) {
      unavailableItems.push({ productId, reason: product.stock > 0 ? `Only ${product.stock} left. Remove this item or update your bag.` : "This product is out of stock.", availableStock: Number.isInteger(product.stock) ? product.stock : 0 });
      continue;
    }
    const price = Number(product.price);
    if (!Number.isFinite(price) || price <= 0) {
      unavailableItems.push({ productId, reason: "This product has an invalid price and cannot be ordered.", availableStock: product.stock });
      continue;
    }
    orderItems.push({ product_id: product.id, name: product.name, price, quantity, image: product.images?.[0] || product.image, category: product.category });
    stockUpdates.push({ product, nextStock: product.stock - quantity });
  }
  if (unavailableItems.length) return { unavailableItems };

  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= 3000 ? 0 : 99;
  const orderData: Omit<Partial<OrderRecord>, "id"> = {
    user_id: user.id, customer_name: name, customer_email: user.email, items: orderItems,
    subtotal, shipping, total: subtotal + shipping, status: "placed",
    address: [street, city, postal].join(", "), created_at: new Date().toISOString(),
  };
  const changed: Array<{ id: string; previousStock: number }> = [];
  let createdOrderId: string | null = null;
  try {
    for (const update of stockUpdates) {
      await db.update("ecom_products", update.product.id, { stock: update.nextStock });
      changed.push({ id: update.product.id, previousStock: update.product.stock });
    }
    const created = await db.insert("ecom_orders", orderData);
    if (!created || typeof created.id !== "string") throw new Error("The order could not be saved.");
    createdOrderId = created.id;
    for (const cart of ownedCarts) await db.remove("ecom_carts", cart.id);
  } catch (error) {
    if (createdOrderId) await db.remove("ecom_orders", createdOrderId).catch(() => undefined);
    for (const item of changed.reverse()) await db.update("ecom_products", item.id, { stock: item.previousStock }).catch(() => undefined);
    throw error;
  }

  await notifications.create({
    user_id: user.id, title: "Order placed", product_name: orderItems[0]?.name,
    product_image: orderItems[0]?.image, order_id: createdOrderId!,
    message: orderItems.length > 1 ? orderItems[0].name + " and " + (orderItems.length - 1) + " more item(s) are in your order." : (orderItems[0]?.name || "Your item") + " is in your order.",
    href: "/ecommerce/orders",
  }).catch(() => undefined);

  revalidatePath("/ecommerce"); revalidatePath("/ecommerce/cart"); revalidatePath("/ecommerce/checkout"); revalidatePath("/ecommerce/orders");
  return { id: createdOrderId! };
}
