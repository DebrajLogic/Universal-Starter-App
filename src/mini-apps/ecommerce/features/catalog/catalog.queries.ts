import "server-only";
import { auth, db } from "@/MainApp/server";
import { EcommercePromptSchema, ProductCategorySchema } from "./catalog.types";

export async function getProductCategories(): Promise<string[]> {
  const rows = await db.getAll<unknown>("ecom_categories");
  const categories = rows.flatMap(row => {
    const parsed = ProductCategorySchema.safeParse(row);
    return parsed.success ? [parsed.data.name] : [];
  });
  return [...new Set(categories)];
}

export async function getEcommercePrompts(): Promise<Array<{ id: string; name: string; body: string; created_at?: string }>> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) return [];
  const rows = await db.getAll<unknown>("ecom_ai_prompts");
  return rows.flatMap(row => {
    const parsed = EcommercePromptSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}
