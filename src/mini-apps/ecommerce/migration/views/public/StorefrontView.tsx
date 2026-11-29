import { getStorefrontSignals } from "../../features/storefront/storefront.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { StorefrontClient } from "../../features/storefront/components/StorefrontClient";

export async function StorefrontView() {
  const signals = await getStorefrontSignals();
  return <EcommerceShell><StorefrontClient reviews={signals.reviews} bestSellerUnits={signals.bestSellerUnits} purchasedProductIds={signals.purchasedProductIds} /></EcommerceShell>;
}
