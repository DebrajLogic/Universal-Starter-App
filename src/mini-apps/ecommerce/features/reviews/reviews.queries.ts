import "server-only";
import { auth, db } from "@/MainApp/server";
import type { Review } from "../../data/types";

export async function getReviews(): Promise<Review[]> {
  const user = await auth.getCurrentUser();
  const rows = await db.getAll<Review>("ecom_reviews");
  return rows.filter((row) => row && (row.visible !== false || row.user_id === user?.id || user?.role === "admin"));
}
