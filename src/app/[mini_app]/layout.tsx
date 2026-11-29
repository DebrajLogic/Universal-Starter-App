import type { ReactNode } from "react";
import { getCartLines } from "@/mini-apps/ecommerce/migration/features/cart/cart.queries";
import { getActiveProducts } from "@/mini-apps/ecommerce/migration/features/products/products.queries";
import type { Product } from "@/mini-apps/ecommerce/migration/shared/types";
import { EcommerceStateProvider } from "@/mini-apps/ecommerce/migration/shared/components/EcommerceStateProvider";

export default async function MiniAppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ mini_app: string }>;
}) {
  const { mini_app } = await params;
  if (mini_app !== "ecommerce") return children;

  // The layout stays mounted across Ecommerce route changes.
  // Fetch the catalog and cart once, then share them across the mini-app.
  const [initialProducts, cartLines] = await Promise.all([getActiveProducts(), getCartLines()]);
  const productsById = new Map<string, Product>(initialProducts.map(product => [product.id, product] as const));
  const initialCart = cartLines.flatMap(line => {
    const product = productsById.get(line.product_id);
    return product ? [{ ...line, product }] : [];
  });

  return <EcommerceStateProvider initialCart={initialCart} initialProducts={initialProducts}>{children}</EcommerceStateProvider>;
}
