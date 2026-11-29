import { getStorefrontSignals } from "../../features/storefront/storefront.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { StorefrontClient } from "../../features/storefront/components/StorefrontClient";

export async function StorefrontView({ slug = [] }: { slug?: string[] }) {
  const signals = await getStorefrontSignals();
  return <EcommerceShell slug={slug}><StorefrontClient reviews={signals.reviews} bestSellerUnits={signals.bestSellerUnits} purchasedProductIds={signals.purchasedProductIds} /></EcommerceShell>;
}
