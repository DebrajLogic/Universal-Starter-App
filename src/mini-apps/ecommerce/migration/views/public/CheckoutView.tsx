import Link from "next/link";
import { auth } from "@/MainApp/server";
import { getCartDetails } from "../../features/cart/cart.queries";
import { EmptyState } from "../../shared/components/EmptyState";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { CheckoutClient } from "../../features/checkout/components/CheckoutClient";

export async function CheckoutView() {
  const user = await auth.getCurrentUser();
  if (!user) return <EcommerceShell><EmptyState title="Sign in to checkout" description="Your bag is ready. Sign in to place your order." action={<Link href="/login?next=%2Fecommerce%2Fcheckout" className="inline-flex rounded-full bg-color_6 px-5 py-3 text-sm font-semibold text-white">Sign in</Link>} /></EcommerceShell>;
  const cartDetails = await getCartDetails();
  if (!cartDetails.length) return <EcommerceShell><EmptyState title="Your bag is empty" description="Add a few products before you check out." action={<Link href="/ecommerce" className="underline">Continue shopping</Link>} /></EcommerceShell>;
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "Shopping bag", href: "/ecommerce/cart" }, { label: "Checkout" }]}><CheckoutClient cartDetails={cartDetails} /></EcommerceShell>;
}
