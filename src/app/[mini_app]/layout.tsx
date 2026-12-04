import { Suspense, type ReactNode } from "react";
import { getCartLines } from "@/mini-apps/ecommerce/features/cart/cart.queries";
import { getActiveProducts } from "@/mini-apps/ecommerce/features/products/products.queries";
import type { Product } from "@/mini-apps/ecommerce/shared/types";
import { EcommerceStateProvider } from "@/mini-apps/ecommerce/shared/components/EcommerceStateProvider";
import { MiniAppChromeProvider } from "@/MainApp/shared/components/MiniAppChromeProvider";

type MiniAppLayoutProps = {
  children: ReactNode;
  params: Promise<{ mini_app: string }>;
};

// SA-MINI-APP-LAYOUT-BOUNDARY
// Show the route shell while Next.js resolves which mini-app is opening.
export default function MiniAppLayout({
  children,
  params,
}: MiniAppLayoutProps) {
  return (
    <Suspense
      fallback={
        <main
          data-component-id="SA-MINI-APP-LAYOUT-LOADING"
          role="status"
          aria-live="polite"
          className="flex min-h-[60vh] items-center justify-center bg-color_1 px-4 py-10 text-color_5"
        >
          Loading mini-app...
        </main>
      }
    >
      <MiniAppLayoutContent params={params}>
        {children}
      </MiniAppLayoutContent>
    </Suspense>
  );
}

// Resolve the mini-app name inside Suspense so dynamic route data never blocks
// the entire page before its loading state has a chance to appear.
async function MiniAppLayoutContent({
  children,
  params,
}: MiniAppLayoutProps) {
  const { mini_app } = await params;

  // Give every mini-app the same Super Admin layout controls without
  // changing the page layout already built inside that mini-app.
  if (mini_app !== "ecommerce") {
    return <MiniAppChromeProvider appId={mini_app}>{children}</MiniAppChromeProvider>;
  }

  // Keep the Ecommerce layout mounted across route changes and load its
  // shared product catalog and cart together instead of one after the other.
  const [initialProducts, cartLines] = await Promise.all([
    getActiveProducts(),
    getCartLines(),
  ]);
  const productsById = new Map<string, Product>(
    initialProducts.map((product) => [product.id, product] as const),
  );
  const initialCart = cartLines.flatMap((line) => {
    const product = productsById.get(line.product_id);
    return product ? [{ ...line, product }] : [];
  });

  return (
    <MiniAppChromeProvider appId={mini_app}>
      <EcommerceStateProvider
        initialCart={initialCart}
        initialProducts={initialProducts}
      >
        {children}
      </EcommerceStateProvider>
    </MiniAppChromeProvider>
  );
}
