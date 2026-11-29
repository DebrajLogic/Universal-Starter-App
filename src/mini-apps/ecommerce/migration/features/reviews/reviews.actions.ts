"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { Order, Review } from "../../shared/types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) throw new Error("Sign in to continue.");
  return user;
}

export async function createReview(data: Omit<Partial<Review>, "id">) {
  const user = await requireUser();
  if (data.user_id !== user.id) throw new Error("Review owner does not match the signed-in account.");
  if (!data.product_id || !data.order_id || !data.customer_name) throw new Error("Review details are incomplete.");
  if (!Number.isInteger(data.rating) || (data.rating ?? 0) < 1 || (data.rating ?? 0) > 5) throw new Error("Choose a rating from 1 to 5 stars.");
  if (typeof data.body !== "string" || data.body.length > 1000) throw new Error("Review text must be 1,000 characters or fewer.");

  const [orders, reviews] = await Promise.all([
    db.getAll<Order>("ecom_orders"),
    db.getAll<Review>("ecom_reviews"),
  ]);
  const eligible = orders.find(order => order.id === data.order_id && order.user_id === user.id && order.status === "delivered" && order.items?.some(item => item.product_id === data.product_id));
  if (!eligible) throw new Error("A delivered order containing this product is required to review it.");
  if (reviews.some(review => review.user_id === user.id && review.product_id === data.product_id)) throw new Error("You have already reviewed this product. Edit your existing review instead.");

  const result = await db.insert("ecom_reviews", { ...data, visible: true, verified_purchase: true });
  revalidatePath("/ecommerce");
  return result;
}

export async function updateReview(id: string, data: Partial<Review>) {
  const user = await requireUser();
  const existing = await db.getById<Review>("ecom_reviews", id);
  if (!existing || (existing.user_id !== user.id && !auth.hasAccess(user.role, "admin"))) throw new Error("You cannot edit this review.");
  if (!auth.hasAccess(user.role, "admin") && ("visible" in data || "verified_purchase" in data || "user_id" in data || "order_id" in data || "product_id" in data)) throw new Error("You cannot change protected review fields.");
  if (data.rating !== undefined && (!Number.isInteger(data.rating) || data.rating < 1 || data.rating > 5)) throw new Error("Choose a rating from 1 to 5 stars.");
  if (data.body !== undefined && (typeof data.body !== "string" || data.body.length > 1000)) throw new Error("Review text must be 1,000 characters or fewer.");
  const result = await db.update("ecom_reviews", id, data);
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  return result;
}

export async function setReviewVisibility(id: string, visible: boolean) {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can moderate reviews.");
  if (!id || typeof visible !== "boolean") throw new Error("Review details are incomplete.");
  const result = await db.update("ecom_reviews", id, { visible });
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  return result;
}
