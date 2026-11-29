import type { ReactNode } from "react";
import { getCartDetails } from "@/mini-apps/ecommerce/migration/features/cart/cart.queries";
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
  // Load the persisted cart once, then let the shared client state own it.
  const initialCart = await getCartDetails();
  return <EcommerceStateProvider initialCart={initialCart}>{children}</EcommerceStateProvider>;
}
