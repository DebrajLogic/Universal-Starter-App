"use server";

import { auth, db } from "@/MainApp/server";
import type { Product, Order, CartRecord, CartLine, Review } from "./types";

async function getUser() {
  return auth.getCurrentUser();
}

async function requireAdmin() {
  const user = await getUser();
  if (!user || user.role !== "admin") throw new Error("Only a store admin can perform this action.");
  return user;
}

async function requireUser() {
  const user = await getUser();
  if (!user) throw new Error("Sign in to continue.");
  return user;
}

export async function readEcommerceCollection(collection: EcommerceCollection) {
  const user = await getUser();

  if (collection === "ecom_products") return db.getAll<Product>("ecom_products");

  if (collection === "ecom_orders") {
    if (!user) return [];
    const rows = await db.getAll<Order>(collection);
    return user.role === "admin" ? rows : rows.filter(row => row.user_id === user.id);
  }

  if (collection === "ecom_reviews") {
    const rows = await db.getAll<Review>(collection);
    return rows.filter(row => row.visible !== false || row.user_id === user?.id || user?.role === "admin");
  }

  if (collection === "ecom_ai_prompts" || collection === "ecom_categories") {
    if (collection === "ecom_ai_prompts" && user?.role !== "admin") return [];
  }

  return db.getAll(collection);
}

export async function readEcommerceCart(userId: string): Promise<CartLine[]> {
  const user = await getUser();
  if (userId !== "guest" && (!user || user.id !== userId)) {
    throw new Error("You can only access your own cart.");
  }
  if (userId === "guest" && user) {
    // Guest cart is kept separate from the signed-in cart.
  }
  const carts = await db.getAll<CartRecord>("ecom_carts");
  const quantities = new Map<string, number>();
  for (const cart of carts.filter(item => item.user_id === userId)) {
    for (const item of cart.items ?? []) {
      if (!item || typeof item.product_id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) continue;
      quantities.set(item.product_id, Math.max(quantities.get(item.product_id) ?? 0, item.quantity));
    }
  }
  return Array.from(quantities, ([product_id, quantity]) => ({ product_id, quantity }));
}

export async function readEcommerceProduct(id: string): Promise<Product | null> {
  return db.getById<Product>("ecom_products", id);
}

export async function createEcommerceProduct(data: Partial<Product>) {
  await requireAdmin();
  return db.insert("ecom_products", data);
}

export async function updateEcommerceProduct(id: string, data: Partial<Product>) {
  await requireAdmin();
  return db.update("ecom_products", id, data);
}

export async function reduceEcommerceProductStock(id: string, quantity: number) {
  await requireUser();
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Invalid product quantity.");
  const product = await db.getById<Product>("ecom_products", id);
  if (!product || !product.active) throw new Error("This product is no longer available.");
  if (product.stock < quantity) throw new Error(product.name + " does not have enough stock.");
  return db.update("ecom_products", id, { stock: product.stock - quantity });
}

export async function deleteEcommerceProduct(id: string) {
  await requireAdmin();
  return db.remove("ecom_products", id);
}

export async function createEcommerceOrder(data: Omit<Partial<Order>, "id">) {
  const user = await requireUser();
  if (data.user_id !== user.id) throw new Error("Order owner does not match the signed-in account.");
  return db.insert("ecom_orders", data);
}

export async function updateEcommerceOrder(id: string, data: Partial<Order>) {
  await requireAdmin();
  return db.update("ecom_orders", id, data);
}

export async function deleteEcommerceOrder(id: string) {
  await requireAdmin();
  return db.remove("ecom_orders", id);
}

export async function saveEcommerceCart(userId: string, items: CartLine[]): Promise<void> {
  const user = await getUser();
  if (userId !== "guest" && (!user || user.id !== userId)) {
    throw new Error("You can only save your own cart.");
  }
  const carts = await db.getAll<CartRecord>("ecom_carts");
  const matching = carts.filter(cart => cart.user_id === userId);
  const [primary, ...duplicates] = matching;
  if (primary) await db.update("ecom_carts", primary.id, { items });
  else await db.insert("ecom_carts", { user_id: userId, items });
  for (const duplicate of duplicates) await db.remove("ecom_carts", duplicate.id);
}

export async function createEcommerceReview(data: Omit<Partial<Review>, "id">) {
  const user = await requireUser();
  if (data.user_id !== user.id) throw new Error("Review owner does not match the signed-in account.");
  if (!data.product_id || !data.order_id || !data.customer_name) throw new Error("Review details are incomplete.");
  if (!Number.isInteger(data.rating) || (data.rating ?? 0) < 1 || (data.rating ?? 0) > 5) throw new Error("Choose a rating from 1 to 5 stars.");
  if (typeof data.body !== "string" || data.body.length > 1000) throw new Error("Review text must be 1,000 characters or fewer.");
  const [orders, reviews] = await Promise.all([
    db.getAll<Order>("ecom_orders"),
    db.getAll<Review>("ecom_reviews"),
  ]);
  const eligible = orders.find(order => order.id === data.order_id && order.user_id === user.id &&
    order.status === "delivered" && order.items?.some(item => item.product_id === data.product_id));
  if (!eligible) throw new Error("A delivered order containing this product is required to review it.");
  if (reviews.some(review => review.user_id === user.id && review.product_id === data.product_id)) {
    throw new Error("You have already reviewed this product. Edit your existing review instead.");
  }
  return db.insert("ecom_reviews", { ...data, visible: true, verified_purchase: true });
}

export async function updateEcommerceReview(id: string, data: Partial<Review>) {
  const user = await requireUser();
  const existing = await db.getById<Review>("ecom_reviews", id);
  if (!existing || (existing.user_id !== user.id && user.role !== "admin")) throw new Error("You cannot edit this review.");
  if (user.role !== "admin" && ("visible" in data || "verified_purchase" in data || "user_id" in data || "order_id" in data || "product_id" in data)) {
    throw new Error("You cannot change protected review fields.");
  }
  return db.update("ecom_reviews", id, data);
}

export async function deleteEcommerceReview(id: string) {
  const user = await requireUser();
  const existing = await db.getById<Review>("ecom_reviews", id);
  if (!existing || (existing.user_id !== user.id && user.role !== "admin")) throw new Error("You cannot delete this review.");
  return db.remove("ecom_reviews", id);
}

export async function createEcommerceCategory(name: string) {
  await requireAdmin();
  return db.insert("ecom_categories", { name });
}

export async function createEcommercePrompt(data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim();
  const body = data.body.trim();
  if (!name || !body) throw new Error("Prompt name and instructions are required.");
  return db.insert("ecom_ai_prompts", { name, body });
}

export async function updateEcommercePrompt(id: string, data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim();
  const body = data.body.trim();
  if (!id || !name || !body) throw new Error("Prompt details are incomplete.");
  return db.update("ecom_ai_prompts", id, { name, body });
}

export async function deleteEcommercePrompt(id: string) {
  await requireAdmin();
  if (!id) throw new Error("A prompt ID is required.");
  return db.remove("ecom_ai_prompts", id);
}

export async function readEcommercePrompts() {
  await requireAdmin();
  return db.getAll<{ id: string; name: string; body: string; created_at?: string }>("ecom_ai_prompts");
}

export async function cleanupEcommerceAccount(userId: string) {
  const user = await requireUser();
  if (user.id !== userId && user.role !== "admin") throw new Error("You cannot clean up another account.");
  const [orders, reviews, carts] = await Promise.all([
    db.getAll<Order>("ecom_orders"),
    db.getAll<Review>("ecom_reviews"),
    db.getAll<CartRecord>("ecom_carts"),
  ]);
  for (const order of orders.filter(item => item.user_id === userId)) await db.remove("ecom_orders", order.id);
  for (const review of reviews.filter(item => item.user_id === userId)) await db.remove("ecom_reviews", review.id);
  for (const cart of carts.filter(item => item.user_id === userId)) await db.remove("ecom_carts", cart.id);
}
