import "server-only";
import { auth, db } from "@/MainApp/server";
import { OrderSchema, type OrderRecord } from "./orders.types";

function normalizeOrders(rows: unknown[]): OrderRecord[] {
  return rows.flatMap(row => {
    const parsed = OrderSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function getCustomerOrders(): Promise<OrderRecord[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) return [];
  const rows = await db.getAll<unknown>("ecom_orders");
  return normalizeOrders(rows).filter(order => order.user_id === user.id)
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

export async function getAdminOrders(): Promise<OrderRecord[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can view all orders.");
  const rows = await db.getAll<unknown>("ecom_orders");
  return normalizeOrders(rows).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

export async function getCustomerOrderById(id: string): Promise<OrderRecord | null> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user") || !id) return null;
  const row = await db.getById<unknown>("ecom_orders", id);
  const parsed = OrderSchema.safeParse(row);
  return parsed.success && parsed.data.user_id === user.id ? parsed.data : null;
}
