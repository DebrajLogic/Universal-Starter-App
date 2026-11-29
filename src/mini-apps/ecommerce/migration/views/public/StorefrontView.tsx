import { auth } from "@/MainApp/server";
import { getProducts } from "../../features/products/products.queries";
import { getStorefrontSignals } from "../../features/storefront/storefront.queries";
import { getCartLines } from "../../features/cart/cart.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { StorefrontClient } from "../../features/storefront/components/StorefrontClient";

export async function StorefrontView() {
  const user = await auth.getCurrentUser();
  const cartOwnerId = user?.id ?? "guest";

  const [products, signals, initialCart] = await Promise.all([
    getProducts(),
    getStorefrontSignals(),
    getCartLines(cartOwnerId),
  ]);

  return (
    <EcommerceShell>
      <StorefrontClient
        products={products}
        reviews={signals.reviews}
        bestSellerUnits={signals.bestSellerUnits}
        purchasedProductIds={signals.purchasedProductIds}
        userId={user?.id ?? null}
        initialCart={initialCart}
      />
    </EcommerceShell>
  );
}
