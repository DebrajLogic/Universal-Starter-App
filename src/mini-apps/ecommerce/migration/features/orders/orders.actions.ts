"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { OrderRecord, OrderStatus } from "./orders.types";

async function requireAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can manage orders.");
  return user;
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  await requireAdmin();
  const allowed: OrderStatus[] = ["placed", "processing", "shipped", "delivered", "cancelled"];
  if (!id || !allowed.includes(status)) throw new Error("Choose a valid order status.");
  const existing = await db.getById<OrderRecord>("ecom_orders", id);
  if (!existing) throw new Error("This order no longer exists.");
  const updated = await db.update("ecom_orders", id, { status });
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/orders");
  return updated;
}

export async function deleteOrderRecord(id: string) {
  await requireAdmin();
  if (!id) throw new Error("An order ID is required.");
  await db.remove("ecom_orders", id);
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/orders");
}
