import "server-only";
import { auth, db } from "@/MainApp/server";

export async function getProductCategories(): Promise<string[]> {
  const rows = await db.getAll<{ id: string; name: string }>("ecom_categories");
  return [...new Set(rows.map(row => row.name).filter((name): name is string => typeof name === "string" && Boolean(name.trim())).map(name => name.trim()))];
}

export async function getEcommercePrompts(): Promise<Array<{ id: string; name: string; body: string; created_at?: string }>> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) return [];
  const rows = await db.getAll<{ id: string; name: string; body: string; created_at?: string }>("ecom_ai_prompts");
  return rows.filter(row => typeof row.id === "string" && typeof row.name === "string" && typeof row.body === "string");
}
