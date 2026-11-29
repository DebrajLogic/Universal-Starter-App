import "server-only";
import { db } from "@/MainApp/server";
import type { Product } from "../../data/types";

export async function getProducts(): Promise<Product[]> {
  const rows = await db.getAll<Product>("ecom_products");
  return rows.filter((row) => row && typeof row.id === "string" && typeof row.name === "string" && typeof row.price === "number");
}

export async function getProductById(id: string): Promise<Product | null> {
  return db.getById<Product>("ecom_products", id);
}
