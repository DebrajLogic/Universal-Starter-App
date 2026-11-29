import "server-only";
import { auth, db } from "@/MainApp/server";
import type { Product } from "../../shared/types";

export async function getActiveProducts(): Promise<Product[]> {
  const rows = await db.getAll<Product>("ecom_products");
  return rows.filter(product => product && typeof product.id === "string" && product.active === true && typeof product.name === "string");
}

// Keep a familiar name for views that load the public catalog.
export const getProducts = getActiveProducts;

export async function getAdminProducts(): Promise<Product[]> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) throw new Error("Only a store admin can view product management.");
  const rows = await db.getAll<Product>("ecom_products");
  return rows.filter(product => product && typeof product.id === "string" && typeof product.name === "string");
}

export async function getProductById(id: string): Promise<Product | null> {
  if (!id) return null;
  const product = await db.getById<Product>("ecom_products", id);
  return product && product.active ? product : null;
}
