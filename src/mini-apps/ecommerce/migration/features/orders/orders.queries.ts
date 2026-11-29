import "server-only";
import { auth, db } from "@/MainApp/server";
import type { OrderRecord } from "./orders.types";

export async function getCustomerOrders(): Promise<OrderRecord[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) return [];
  const rows = await db.getAll<OrderRecord>("ecom_orders");
  return rows.filter(order => order && order.user_id === user.id && typeof order.id === "string")
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

export async function getAdminOrders(): Promise<OrderRecord[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can view all orders.");
  const rows = await db.getAll<OrderRecord>("ecom_orders");
  return rows.filter(order => order && typeof order.id === "string")
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

export async function getCustomerOrderById(id: string): Promise<OrderRecord | null> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user") || !id) return null;
  const order = await db.getById<OrderRecord>("ecom_orders", id);
  return order?.user_id === user.id ? order : null;
}
