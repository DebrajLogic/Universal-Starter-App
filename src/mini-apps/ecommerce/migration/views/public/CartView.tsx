import { getCartDetails } from "../../features/cart/cart.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { CartClient } from "../../features/cart/components/CartClient";

export async function CartView() {
  const cartDetails = await getCartDetails();
  return <EcommerceShell><CartClient initialCart={cartDetails} /></EcommerceShell>;
}
