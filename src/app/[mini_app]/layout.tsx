import type { ReactNode } from "react";
import { getCartLines } from "@/mini-apps/ecommerce/migration/features/cart/cart.queries";
import { getActiveProducts } from "@/mini-apps/ecommerce/migration/features/products/products.queries";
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

  // This layout stays mounted while customers move between Ecommerce routes.
  // Load the catalog and persisted cart once, then share them across the mini-app.
  const [initialProducts, cartLines] = await Promise.all([getActiveProducts(), getCartLines()]);
  const productsById = new Map(initialProducts.map(product => [product.id, product]));
  const initialCart = cartLines.flatMap(line => {
    const product = productsById.get(line.product_id);
    return product ? [{ ...line, product }] : [];
  });

  return <EcommerceStateProvider initialCart={initialCart} initialProducts={initialProducts}>{children}</EcommerceStateProvider>;
}
