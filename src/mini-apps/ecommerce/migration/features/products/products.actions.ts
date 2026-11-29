"use server";
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import type { Product } from "../../shared/types";

async function requireAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can perform this action.");
  return user;
}

export async function createProduct(data: Partial<Product>) {
  await requireAdmin();
  const name = data.name?.trim();
  if (!name || !data.category || !Number.isFinite(data.price) || (data.price ?? 0) <= 0) throw new Error("Enter a product name, category, and valid price.");
  if (!Number.isInteger(data.stock) || (data.stock ?? -1) < 0) throw new Error("Stock must be a whole number of zero or more.");
  const result = await db.insert("ecom_products", { ...data, name });
  revalidatePath("/ecommerce");
  return result;
}

export async function updateProduct(id: string, data: Partial<Product>) {
  await requireAdmin();
  if (!id) throw new Error("A product ID is required.");
  if (data.stock !== undefined && (!Number.isInteger(data.stock) || data.stock < 0)) throw new Error("Stock must be a whole number of zero or more.");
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
  const existing = await db.getAll<{ name: string }>("ecom_categories");
  if (existing.some(item => item.name.toLowerCase() === cleanName.toLowerCase())) throw new Error("That category already exists.");
  const result = await db.insert("ecom_categories", { name: cleanName });
  revalidatePath("/ecommerce");
  return result;
}

export async function createEcommercePrompt(data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim();
  const body = data.body.trim();
  if (!name || !body) throw new Error("Prompt name and instructions are required.");
  const result = await db.insert("ecom_ai_prompts", { name, body });
  revalidatePath("/ecommerce/admin/products");
  return result;
}

export async function updateEcommercePrompt(id: string, data: { name: string; body: string }) {
  await requireAdmin();
  const name = data.name.trim();
  const body = data.body.trim();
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
