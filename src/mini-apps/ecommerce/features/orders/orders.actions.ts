"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { OrderSchema, OrderStatusSchema } from "./orders.types";
import { createNotificationRecord } from "@/shared/notifications/notification.actions";
import { getNotificationPreferences } from "@/shared/notifications/notification-preferences.actions";

async function requireAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can manage orders.");
  return user;
}

export async function updateOrderStatus(id: string, status: unknown) {
  await requireAdmin();
  const parsedStatus = OrderStatusSchema.safeParse(status);
  if (!id || !parsedStatus.success) throw new Error("Choose a valid order status.");
  const existingRow = await db.getById<unknown>("ecom_orders", id);
  const existing = OrderSchema.safeParse(existingRow);
  if (!existing.success) throw new Error("This order no longer exists or contains invalid data.");
  const previousStatus = existing.data.status;
  const updated = await db.update("ecom_orders", id, { status: parsedStatus.data });

  if (previousStatus !== parsedStatus.data) {
    const preferences = await getNotificationPreferences();
    if (preferences.orderAlerts) {
      await createNotificationRecord({
        user_id: (await auth.getCurrentUser())!.id,
        title: "Order status changed",
        message: "Order #" + id.slice(0, 8) + " is now " + parsedStatus.data + ".",
        order_id: id,
        href: "/ecommerce/admin/dashboard?tab=store-orders&subtab=store-orders-all",
      });
    }
  }

  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/lab");
  revalidatePath("/ecommerce/admin/dashboard");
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
