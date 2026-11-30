import type { ReactNode } from "react";
import { getCartLines } from "@/mini-apps/ecommerce/features/cart/cart.queries";
import { getActiveProducts } from "@/mini-apps/ecommerce/features/products/products.queries";
import type { Product } from "@/mini-apps/ecommerce/shared/types";
import { EcommerceStateProvider } from "@/mini-apps/ecommerce/shared/components/EcommerceStateProvider";
import { MiniAppChromeProvider } from "@/MainApp/shared/components/MiniAppChromeProvider";

export default async function MiniAppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ mini_app: string }>;
}) {
  const { mini_app } = await params;

  // The chrome provider gives every mini-app the same Super Admin layout controls.
  // It uses display: contents, so the existing page layout stays unchanged.
  if (mini_app !== "ecommerce") {
    return <MiniAppChromeProvider appId={mini_app}>{children}</MiniAppChromeProvider>;
  }

  // The layout stays mounted across Ecommerce route changes.
  // Fetch the catalog and cart once, then share them across the mini-app.
  const [initialProducts, cartLines] = await Promise.all([getActiveProducts(), getCartLines()]);
  const productsById = new Map<string, Product>(initialProducts.map(product => [product.id, product] as const));
  const initialCart = cartLines.flatMap(line => {
    const product = productsById.get(line.product_id);
    return product ? [{ ...line, product }] : [];
  });

  return (
    <MiniAppChromeProvider appId={mini_app}>
      <EcommerceStateProvider initialCart={initialCart} initialProducts={initialProducts}>
        {children}
      </EcommerceStateProvider>
    </MiniAppChromeProvider>
  );
}
