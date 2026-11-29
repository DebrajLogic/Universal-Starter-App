import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { CartClient } from "../../features/cart/components/CartClient";

export async function CartView() {
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "Shopping bag" }]}><CartClient /></EcommerceShell>;
}
