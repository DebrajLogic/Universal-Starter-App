// SA-ECOM-APP-LAYOUT
// Keep cart and catalog state inside Ecommerce, not inside MainApp's router.

import { Suspense, type ReactNode } from "react";

import { getCartLines } from "./features/cart/cart.queries";
import { getActiveProducts } from "./features/products/products.queries";
import { EcommerceStateProvider } from "./views/shared/components/EcommerceStateProvider";
import type { Product } from "./shared/types";

export default function EcommerceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div
          data-component-id="SA-ECOM-APP-LAYOUT-LOADING"
          role="status"
          aria-live="polite"
          className="min-h-[60vh] animate-pulse bg-color_1"
        >
          <span className="sr-only">Preparing your store...</span>
        </div>
      }
    >
      <EcommerceLayoutContent>{children}</EcommerceLayoutContent>
    </Suspense>
  );
}

async function EcommerceLayoutContent({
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
