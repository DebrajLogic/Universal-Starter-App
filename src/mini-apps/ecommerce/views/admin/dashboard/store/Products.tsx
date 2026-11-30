import { getAdminProducts } from "../../../../features/products/products.queries";
import { getProductCategories, getEcommercePrompts } from "../../../../features/catalog/catalog.queries";
import { AdminProductsClient } from "../../../../features/products/components/AdminProductsClient";
import { EcommerceShell } from "../../../../shared/components/EcommerceShell";

export async function Products({ slug = [] }: { slug?: string[] }) {
  const [products, categories, prompts] = await Promise.all([getAdminProducts(), getProductCategories(), getEcommercePrompts()]);
  return <EcommerceShell slug={slug}><AdminProductsClient initialProducts={products} initialCategories={categories} initialPrompts={prompts} /></EcommerceShell>;
}
