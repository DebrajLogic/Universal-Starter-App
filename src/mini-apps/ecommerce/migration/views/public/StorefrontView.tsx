import { auth } from "@/MainApp/server";
import { getProducts } from "../../features/products/products.queries";
import { getStorefrontSignals } from "../../features/storefront/storefront.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { StorefrontClient } from "../../features/storefront/components/StorefrontClient";

export async function StorefrontView() {
  const [user, products, signals] = await Promise.all([
    auth.getCurrentUser(),
    getProducts(),
    getStorefrontSignals(),
  ]);

  return (
    <EcommerceShell>
      <StorefrontClient
        products={products}
        reviews={signals.reviews}
        bestSellerUnits={signals.bestSellerUnits}
        purchasedProductIds={signals.purchasedProductIds}
        userId={user?.id ?? null}
      />
    </EcommerceShell>
  );
}
