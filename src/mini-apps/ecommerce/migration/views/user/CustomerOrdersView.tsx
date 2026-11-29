import { getCustomerOrders } from "../../features/orders/orders.queries";
import { CustomerOrdersClient } from "../../features/orders/components/CustomerOrdersClient";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function CustomerOrdersView() {
  const orders = await getCustomerOrders();
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "My orders" }]}>
    <section className="py-8">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Order history</p>
      <h1 className="mt-2 font-serif text-4xl">Your orders</h1>
      <div className="mt-6"><CustomerOrdersClient orders={orders} /></div>
    </section>
  </EcommerceShell>;
}
