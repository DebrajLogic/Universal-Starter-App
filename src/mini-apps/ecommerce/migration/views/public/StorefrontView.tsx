import { auth } from "@/MainApp/server";
import { getActiveProducts } from "../../features/products/products.queries";
import { getStorefrontSignals } from "../../features/storefront/storefront.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { StorefrontClient } from "../../features/storefront/components/StorefrontClient";

export async function StorefrontView() {
  const user = await auth.getCurrentUser();
  const signals = await getStorefrontSignals();
  return <EcommerceShell><StorefrontClient reviews={signals.reviews} bestSellerUnits={signals.bestSellerUnits} purchasedProductIds={signals.purchasedProductIds} userId={user?.id ?? null} /></EcommerceShell>;
}
