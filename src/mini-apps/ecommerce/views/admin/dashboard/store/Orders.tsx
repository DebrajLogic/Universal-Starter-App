import { getAdminOrders } from "../../../../features/orders/orders.queries";
import { AdminOrdersClient } from "../../../../features/orders/components/AdminOrdersClient";
import { EcommerceShell } from "../../../../shared/components/EcommerceShell";

export async function Orders({ slug = [] }: { slug?: string[] }) {
  const orders = await getAdminOrders();
  return <EcommerceShell slug={slug}><div className="py-8"><AdminOrdersClient initialOrders={orders} /></div></EcommerceShell>;
}
