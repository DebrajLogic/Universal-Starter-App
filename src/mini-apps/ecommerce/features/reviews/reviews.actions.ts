"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { OrderSchema } from "../../shared/record-schemas";
import { ReviewInputSchema, ReviewSchema, ReviewUpdateSchema, type Review } from "./reviews.types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) throw new Error("Sign in to continue.");
  return user;
}

function firstIssue(error: { issues: Array<{ message: string }> }) {
  return error.issues[0]?.message || "Review details are invalid.";
}

export async function createReview(data: unknown) {
  const user = await requireUser();
  const parsed = ReviewInputSchema.safeParse(data);
  if (!parsed.success) throw new Error(firstIssue(parsed.error));
  if (parsed.data.user_id !== user.id) throw new Error("Review owner does not match the signed-in account.");

  const [rawOrders, rawReviews] = await Promise.all([
    db.getAll<unknown>("ecom_orders"),
    db.getAll<unknown>("ecom_reviews"),
  ]);
  const orders = rawOrders.flatMap(row => {
    const result = OrderSchema.safeParse(row);
    return result.success ? [result.data] : [];
  });
  const reviews = rawReviews.flatMap(row => {
    const result = ReviewSchema.safeParse(row);
    return result.success ? [result.data] : [];
  });
  const eligible = orders.find(order => order.id === parsed.data.order_id && order.user_id === user.id && order.status === "delivered" && order.items.some(item => item.product_id === parsed.data.product_id));
  if (!eligible) throw new Error("A delivered order containing this product is required to review it.");
  if (reviews.some(review => review.user_id === user.id && review.product_id === parsed.data.product_id)) throw new Error("You have already reviewed this product. Edit your existing review instead.");

  const result = await db.insert("ecom_reviews", { ...parsed.data, visible: true, verified_purchase: true });
  revalidatePath("/ecommerce");
  return result;
}

export async function updateReview(id: string, data: Partial<Review>) {
  const user = await requireUser();
  const existingRow = await db.getById<unknown>("ecom_reviews", id);
  const existingResult = ReviewSchema.safeParse(existingRow);
  if (!existingResult.success || (existingResult.data.user_id !== user.id && !auth.hasAccess(user.role, "admin"))) throw new Error("You cannot edit this review.");
  if (!auth.hasAccess(user.role, "admin") && ("visible" in data || "verified_purchase" in data || "user_id" in data || "order_id" in data || "product_id" in data)) throw new Error("You cannot change protected review fields.");

  const parsed = ReviewUpdateSchema.safeParse(data);
  if (!parsed.success) throw new Error(firstIssue(parsed.error));
  const result = await db.update("ecom_reviews", id, parsed.data);
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/lab");
  return result;
}

export async function setReviewVisibility(id: string, visible: boolean) {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can moderate reviews.");
  if (!id || typeof visible !== "boolean") throw new Error("Review details are incomplete.");
  const result = await db.update("ecom_reviews", id, { visible });
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/lab");
  return result;
}

export async function deleteReview(id: string) {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can delete reviews.");
  if (!id) throw new Error("A review ID is required.");
  await db.remove("ecom_reviews", id);
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/lab");
}
