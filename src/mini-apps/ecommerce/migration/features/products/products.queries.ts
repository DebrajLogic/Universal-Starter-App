import "server-only";
import { db } from "@/MainApp/server";
import type { Product } from "../../shared/types";

export async function getProductById(id: string): Promise<Product | null> {
  const product = await db.getById<Product>("ecom_products", id);
  return product && product.active ? product : null;
}
