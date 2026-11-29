"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { Order } from "../../data/types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) throw new Error("Sign in to continue.");
  return user;
}
async function requireAdmin() {
  const user = await requireUser();
  if (!auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can perform this action.");
  return user;
}
export async function createOrder(data: Omit<Partial<Order>, "id">) {
  const user = await requireUser();
  if (data.user_id !== user.id) throw new Error("Order owner does not match the signed-in account.");
  const result = await db.insert("ecom_orders", data);
  revalidatePath("/ecommerce/orders");
  return result;
}
export async function updateOrder(id: string, data: Partial<Order>) {
  await requireAdmin();
  const result = await db.update("ecom_orders", id, data);
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/orders");
  return result;
}
export async function deleteOrder(id: string) {
  await requireAdmin();
  await db.remove("ecom_orders", id);
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/orders");
}
