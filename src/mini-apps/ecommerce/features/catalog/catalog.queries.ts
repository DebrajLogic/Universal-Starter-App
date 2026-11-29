import "server-only";
import { auth, db } from "@/MainApp/server";

export async function getProductCategories(): Promise<string[]> {
  const rows = await db.getAll<{ id: string; name: string }>("ecom_categories");
  return rows.map((row) => row.name).filter((name): name is string => typeof name === "string" && Boolean(name.trim()));
}

export async function getEcommercePrompts() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) return [];
  return db.getAll<{ id: string; name: string; body: string; created_at?: string }>("ecom_ai_prompts");
}
