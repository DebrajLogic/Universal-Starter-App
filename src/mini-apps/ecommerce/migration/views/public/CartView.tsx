import { auth } from "@/MainApp/server";
import { getCartDetails } from "../../features/cart/cart.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { CartClient } from "../../features/cart/components/CartClient";

export async function CartView() {
  const user = await auth.getCurrentUser();
  const userId = user?.id ?? "guest";
  const cartDetails = await getCartDetails(userId);
  return <EcommerceShell><CartClient initialCart={cartDetails} userId={user?.id ?? null} /></EcommerceShell>;
}
