import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { CartClient } from "../../features/cart/components/CartClient";

export async function CartView({ slug = [] }: { slug?: string[] }) {
  return <EcommerceShell slug={slug}><CartClient /></EcommerceShell>;
}
