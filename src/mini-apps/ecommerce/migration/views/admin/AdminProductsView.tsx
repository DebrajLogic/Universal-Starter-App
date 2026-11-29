import { getAdminProducts } from "../../features/products/products.queries";
import { getProductCategories } from "../../features/catalog/catalog.queries";
import { AdminProductsClient } from "../../features/products/components/AdminProductsClient";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function AdminProductsView() {
  const [products, categories] = await Promise.all([getAdminProducts(), getProductCategories()]);
  return <EcommerceShell><AdminProductsClient initialProducts={products} initialCategories={categories} /></EcommerceShell>;
}
