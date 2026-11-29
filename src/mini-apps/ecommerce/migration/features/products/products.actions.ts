"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { Product } from "../../shared/types";

async function requireAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can perform this action.");
  return user;
}
function validateProduct(data: Partial<Product>) {
  if (data.name !== undefined && (typeof data.name !== "string" || !data.name.trim())) throw new Error("Product name is required.");
  if (data.category !== undefined && (typeof data.category !== "string" || !data.category.trim())) throw new Error("Choose a product category.");
  if (data.price !== undefined && (!Number.isFinite(data.price) || data.price <= 0)) throw new Error("Product price must be greater than zero.");
  if (data.stock !== undefined && (!Number.isInteger(data.stock) || data.stock < 0 || data.stock > 99999)) throw new Error("Stock must be a whole number from zero to 99,999.");
  if (data.discount_percent !== undefined && (!Number.isInteger(data.discount_percent) || data.discount_percent < 0 || data.discount_percent > 95)) throw new Error("Discount must be a whole number from 0 to 95.");
  if (data.compare_at_price !== undefined && data.compare_at_price !== null && (!Number.isFinite(data.compare_at_price) || data.compare_at_price <= 0)) throw new Error("Compare-at price must be greater than zero.");
  if (data.images !== undefined && (!Array.isArray(data.images) || data.images.some(url => typeof url !== "string"))) throw new Error("Product images must be a list of URLs.");
}

export async function createProduct(data: Partial<Product>) {
  await requireAdmin();
  validateProduct(data);
  const name = data.name?.trim();
  if (!name || !data.category || !Number.isFinite(data.price) || (data.price ?? 0) <= 0) throw new Error("Enter a product name, category, and valid price.");
  if (data.description !== undefined && typeof data.description !== "string") throw new Error("Product description must be text.");
  const result = await db.insert("ecom_products", { ...data, name });
  revalidatePath("/ecommerce");
  return result;
}
export async function updateProduct(id: string, data: Partial<Product>) {
  await requireAdmin();
  if (!id) throw new Error("A product ID is required.");
  validateProduct(data);
  const result = await db.update("ecom_products", id, { ...data, ...(data.name ? { name: data.name.trim() } : {}) });
  revalidatePath("/ecommerce");
  return result;
}
export async function deleteProduct(id: string) {
  await requireAdmin();
  if (!id) throw new Error("A product ID is required.");
  await db.remove("ecom_products", id);
  revalidatePath("/ecommerce");
}
export async function createProductCategory(name: string) {
  await requireAdmin();
  const cleanName = name.trim().replace(/\s+/g, " ");
  if (!cleanName) throw new Error("Enter a category name.");
  const existing = await db.getAll<{ id: string; name: string }>("ecom_categories");
  if (existing.some(item => item.name.toLowerCase() === cleanName.toLowerCase())) throw new Error("That category already exists.");
  const result = await db.insert("ecom_categories", { name: cleanName });
  revalidatePath("/ecommerce");
  return result;
}
export async function createEcommercePrompt(data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim(), body = data.body.trim();
  if (!name || !body) throw new Error("Prompt name and instructions are required.");
  const result = await db.insert("ecom_ai_prompts", { name, body });
  revalidatePath("/ecommerce/admin/products");
  return result;
}
export async function updateEcommercePrompt(id: string, data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim(), body = data.body.trim();
  if (!id || !name || !body) throw new Error("Prompt details are incomplete.");
  const result = await db.update("ecom_ai_prompts", id, { name, body });
  revalidatePath("/ecommerce/admin/products");
  return result;
}
export async function deleteEcommercePrompt(id: string) {
  await requireAdmin();
  if (!id) throw new Error("A prompt ID is required.");
  await db.remove("ecom_ai_prompts", id);
  revalidatePath("/ecommerce/admin/products");
}
