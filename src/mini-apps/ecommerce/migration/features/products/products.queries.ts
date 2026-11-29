import "server-only";
import { auth, db } from "@/MainApp/server";
import { ProductSchema, type Product } from "./products.types";

function normalizeProducts(rows: unknown[]): Product[] {
  return rows.flatMap(row => {
    const parsed = ProductSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function getActiveProducts(): Promise<Product[]> {
  const rows = await db.getAll<unknown>("ecom_products");
  return normalizeProducts(rows).filter(product => product.active);
}

export const getProducts = getActiveProducts;

export async function getAdminProducts(): Promise<Product[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can view product management.");
  const rows = await db.getAll<unknown>("ecom_products");
  return normalizeProducts(rows);
}

export async function getProductById(id: string): Promise<Product | null> {
  if (!id) return null;
  const row = await db.getById<unknown>("ecom_products", id);
  const parsed = ProductSchema.safeParse(row);
  return parsed.success && parsed.data.active ? parsed.data : null;
}
