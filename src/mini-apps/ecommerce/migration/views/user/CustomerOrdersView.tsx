import { auth } from "@/MainApp/server";
import { getCustomerOrders } from "../../features/orders/orders.queries";
import { getCustomerReviews } from "../../features/reviews/reviews.queries";
import { CustomerOrdersClient } from "../../features/orders/components/CustomerOrdersClient";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function CustomerOrdersView() {
  const [user, orders, reviews] = await Promise.all([
    auth.getCurrentUser(),
    getCustomerOrders(),
    getCustomerReviews(),
  ]);

  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "My orders" }]}>
    <section className="py-8">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Order history</p>
      <h1 className="mt-2 font-serif text-4xl">Your orders</h1>
      <div className="mt-6">
        <CustomerOrdersClient
          orders={orders}
          initialReviews={reviews}
          userId={user?.id || ""}
          customerName={user?.name || user?.email || "Customer"}
        />
      </div>
    </section>
  </EcommerceShell>;
}
