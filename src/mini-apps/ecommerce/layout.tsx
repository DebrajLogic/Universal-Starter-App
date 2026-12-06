// SA-ECOM-APP-LAYOUT
// Keep cart and catalog state inside Ecommerce, not inside MainApp's router.

import type { ReactNode } from "react";

import { getCartLines } from "./features/cart/cart.queries";
import { getActiveProducts } from "./features/products/products.queries";
import { EcommerceStateProvider } from "./views/shared/components/EcommerceStateProvider";
import type { Product } from "./shared/types";

export default async function EcommerceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [initialProducts, cartLines] = await Promise.all([
    getActiveProducts(),
    getCartLines(),
  ]);

  const productsById = new Map<string, Product>(
    initialProducts.map((product) => [product.id, product]),
  );
  const initialCart = cartLines.flatMap((line) => {
    const product = productsById.get(line.product_id);
    return product ? [{ ...line, product }] : [];
  });

  return (
    <EcommerceStateProvider
      initialCart={initialCart}
      initialProducts={initialProducts}
    >
      {children}
    </EcommerceStateProvider>
  );
}
