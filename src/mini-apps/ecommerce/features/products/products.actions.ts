"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { Product } from "../../shared/types";
import { ProductInputSchema, ProductSchema, ProductUpdateSchema } from "./products.types";

async function requireAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can perform this action.");
  return user;
}

function validationMessage(error: { issues: Array<{ message: string }> }) {
  return error.issues[0]?.message || "Product details are invalid.";
}

export async function createProduct(data: unknown) {
  await requireAdmin();
  const parsed = ProductInputSchema.safeParse(data);
  if (!parsed.success) throw new Error(validationMessage(parsed.error));
  const result = await db.insert("ecom_products", parsed.data);
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin");
  return result;
}

export async function updateProduct(id: string, data: unknown) {
  await requireAdmin();
  if (!id) throw new Error("A product ID is required.");
  const parsed = ProductUpdateSchema.safeParse(data);
  if (!parsed.success) throw new Error(validationMessage(parsed.error));
  const result = await db.update("ecom_products", id, parsed.data);
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin");
  return result;
}

export async function importProducts(items: unknown): Promise<{ created: Product[]; errors: Array<{ index: number; message: string }> }> {
  await requireAdmin();
  if (!Array.isArray(items)) return { created: [], errors: [{ index: 0, message: "Import must contain a list of products." }] };

  const categories = await db.getAll<{ id: string; name: string }>("ecom_categories");
  const allowedCategories = new Set(categories.map(item => item.name.trim().toLowerCase()));
  const created: Product[] = [];
  const errors: Array<{ index: number; message: string }> = [];

  for (const [index, item] of items.entries()) {
    const parsed = ProductInputSchema.safeParse(item);
    if (!parsed.success) {
      errors.push({ index, message: validationMessage(parsed.error) });
      continue;
    }
    if (!allowedCategories.has(parsed.data.category.toLowerCase())) {
      errors.push({ index, message: "Choose a category that already exists in your store." });
      continue;
    }
    try {
      const result = await db.insert("ecom_products", parsed.data);
      if (!result || typeof result.id !== "string") {
        errors.push({ index, message: "The product could not be saved." });
        continue;
      }
      const normalized = ProductSchema.safeParse({ ...parsed.data, id: result.id, created_at: result.created_at });
      if (normalized.success) created.push(normalized.data);
      else errors.push({ index, message: validationMessage(normalized.error) });
    } catch {
      errors.push({ index, message: "The product could not be saved. Check this item and try again." });
    }
  }

  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/products");
  return { created, errors };
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  if (!id) throw new Error("A product ID is required.");
  await db.remove("ecom_products", id);
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin");
}

export async function createProductCategory(name: string) {
  await requireAdmin();
  const cleanName = name.trim().replace(/\s+/g, " ");
  if (!cleanName) throw new Error("Enter a category name.");
  const existing = await db.getAll<{ id: string; name: string }>("ecom_categories");
  if (existing.some(item => item.name.toLowerCase() === cleanName.toLowerCase())) throw new Error("That category already exists.");
  const result = await db.insert("ecom_categories", { name: cleanName });
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin");
  return result;
}

export async function createEcommercePrompt(data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim(), body = data.body.trim();
  if (!name || !body) throw new Error("Prompt name and instructions are required.");
  const result = await db.insert("ecom_ai_prompts", { name, body });
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin");
  return result;
}

export async function updateEcommercePrompt(id: string, data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim(), body = data.body.trim();
  if (!id || !name || !body) throw new Error("Prompt details are incomplete.");
  const result = await db.update("ecom_ai_prompts", id, { name, body });
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin");
  return result;
}

export async function deleteEcommercePrompt(id: string) {
  await requireAdmin();
  if (!id) throw new Error("A prompt ID is required.");
  await db.remove("ecom_ai_prompts", id);
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin");
}
