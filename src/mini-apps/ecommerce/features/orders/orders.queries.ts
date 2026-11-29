import "server-only";
import { auth, db } from "@/MainApp/server";
import type { Order } from "../../data/types";

export async function getOrders(): Promise<Order[]> {
  const user = await auth.getCurrentUser();
  if (!user) return [];
  const rows = await db.getAll<Order>("ecom_orders");
  return (user.role === "admin" ? rows : rows.filter((row) => row.user_id === user.id))
    .filter((row) => row && typeof row.id === "string");
}
