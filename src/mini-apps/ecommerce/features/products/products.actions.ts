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

function revalidateProductRoutes() {
  revalidatePath("/ecommerce");
  revalidatePath("/ecommerce/admin");
  revalidatePath("/ecommerce/admin/products");
  revalidatePath("/ecommerce/admin/lab");
}

export async function createProduct(data: unknown) {
  await requireAdmin();
  const parsed = ProductInputSchema.safeParse(data);
  if (!parsed.success) throw new Error(validationMessage(parsed.error));
  const result = await db.insert("ecom_products", parsed.data);
  revalidateProductRoutes();
  return result;
}

export async function updateProduct(id: string, data: unknown) {
  await requireAdmin();
  if (!id) throw new Error("A product ID is required.");
  const parsed = ProductUpdateSchema.safeParse(data);
  if (!parsed.success) throw new Error(validationMessage(parsed.error));
  const result = await db.update("ecom_products", id, parsed.data);
  revalidateProductRoutes();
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

  revalidateProductRoutes();
  return { created, errors };
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  if (!id) throw new Error("A product ID is required.");
  await db.remove("ecom_products", id);
  revalidateProductRoutes();
}

export async function createProductCategory(name: string) {
  await requireAdmin();
  const cleanName = name.trim().replace(/\s+/g, " ");
  if (!cleanName) throw new Error("Enter a category name.");
  const existing = await db.getAll<{ id: string; name: string }>("ecom_categories");
  if (existing.some(item => item.name.toLowerCase() === cleanName.toLowerCase())) throw new Error("That category already exists.");
  const result = await db.insert("ecom_categories", { name: cleanName });
  revalidateProductRoutes();
  return result;
}

export async function deleteProductCategory(name: string) {
  await requireAdmin();
  const cleanName = name.trim();
  if (!cleanName) throw new Error("A category name is required.");
  const [categories, products] = await Promise.all([
    db.getAll<{ id: string; name: string }>("ecom_categories"),
    db.getAll<{ id: string; category?: string }>("ecom_products"),
  ]);
  const category = categories.find(item => item.name.trim().toLowerCase() === cleanName.toLowerCase());
  if (!category) throw new Error("This category no longer exists.");
  const linkedCount = products.filter(item => (item.category || "").trim().toLowerCase() === cleanName.toLowerCase()).length;
  if (linkedCount > 0) {
    throw new Error("Move or rename the " + linkedCount + " product(s) in this category before deleting it.");
  }
  await db.remove("ecom_categories", category.id);
  revalidateProductRoutes();
}

export async function renameProductCategory(oldName: string, newName: string) {
  await requireAdmin();
  const previous = oldName.trim();
  const next = newName.trim().replace(/\s+/g, " ");
  if (!previous || !next) throw new Error("Enter a category name.");
  if (previous.toLowerCase() === next.toLowerCase()) return;
  const [categories, products] = await Promise.all([
    db.getAll<{ id: string; name: string }>("ecom_categories"),
    db.getAll<{ id: string; category?: string }>("ecom_products"),
  ]);
  if (categories.some(item => item.name.toLowerCase() === next.toLowerCase())) {
    throw new Error("That category already exists.");
  }
  const matchingCategory = categories.find(item => item.name.toLowerCase() === previous.toLowerCase());
  if (matchingCategory) await db.update("ecom_categories", matchingCategory.id, { name: next });
  else await db.insert("ecom_categories", { name: next });
  const matchingProducts = products.filter(item => (item.category || "").trim().toLowerCase() === previous.toLowerCase());
  for (const product of matchingProducts) {
    await db.update("ecom_products", product.id, { category: next });
  }
  revalidateProductRoutes();
}

export async function createEcommercePrompt(data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim(), body = data.body.trim();
  if (!name || !body) throw new Error("Prompt name and instructions are required.");
  const result = await db.insert("ecom_ai_prompts", { name, body });
  revalidateProductRoutes();
  return result;
}

export async function updateEcommercePrompt(id: string, data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim(), body = data.body.trim();
  if (!id || !name || !body) throw new Error("Prompt details are incomplete.");
  const result = await db.update("ecom_ai_prompts", id, { name, body });
  revalidateProductRoutes();
  return result;
}

export async function deleteEcommercePrompt(id: string) {
  await requireAdmin();
  if (!id) throw new Error("A prompt ID is required.");
  await db.remove("ecom_ai_prompts", id);
  revalidateProductRoutes();
}
