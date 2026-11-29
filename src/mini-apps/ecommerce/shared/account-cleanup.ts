import { registerAccountCleanup } from "@/MainApp";
import { db } from "@/MainApp/server";

type OwnedRecord = { id: string; user_id: string };

function isOwnedRecord(value: unknown, userId: string): value is OwnedRecord {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === "string" && row.user_id === userId;
}

// Keep account cleanup outside the feature tree so the host can register it
// before deleting an account, without importing the old Ecommerce data layer.
registerAccountCleanup("ecommerce", async user => {
  const [orders, reviews, carts] = await Promise.all([
    db.getAll<unknown>("ecom_orders"),
    db.getAll<unknown>("ecom_reviews"),
    db.getAll<unknown>("ecom_carts"),
  ]);

  for (const row of orders) {
    if (isOwnedRecord(row, user.id)) await db.remove("ecom_orders", row.id);
  }
  for (const row of reviews) {
    if (isOwnedRecord(row, user.id)) await db.remove("ecom_reviews", row.id);
  }
  for (const row of carts) {
    if (isOwnedRecord(row, user.id)) await db.remove("ecom_carts", row.id);
  }
});
