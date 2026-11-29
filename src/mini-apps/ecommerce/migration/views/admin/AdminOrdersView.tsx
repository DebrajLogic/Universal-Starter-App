import { getAdminOrders } from "../../features/orders/orders.queries";
import { AdminOrdersClient } from "../../features/orders/components/AdminOrdersClient";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function AdminOrdersView() {
  const orders = await getAdminOrders();
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "Admin dashboard", href: "/ecommerce/admin" }, { label: "Orders" }]}><div className="py-8"><AdminOrdersClient initialOrders={orders} /></div></EcommerceShell>;
}
