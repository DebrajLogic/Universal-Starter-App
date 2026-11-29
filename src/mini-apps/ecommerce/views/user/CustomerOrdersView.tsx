import { auth } from "@/MainApp/server";
import { getCustomerOrders } from "../../features/orders/orders.queries";
import { getCustomerReviews } from "../../features/reviews/reviews.queries";
import { CustomerOrdersClient } from "../../features/orders/components/CustomerOrdersClient";
import { DashboardShell } from "@/MainApp/shared/components/DashboardShell";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function CustomerOrdersView({ slug = [] }: { slug?: string[] }) {
  const [user, orders, reviews] = await Promise.all([
    auth.getCurrentUser(),
    getCustomerOrders(),
    getCustomerReviews(),
  ]);

  return (
    <EcommerceShell slug={slug}>
      <DashboardShell
        brandName="ShopCraft"
        brandSubtitle="Your account"
        eyebrow="Order history"
        title="Your orders"
        description="Track purchases, review past orders, and manage your account."
        roleLabel="Customer account"
        wrapperClassName="mt-4"
        navGroups={[{
          label: "Account",
          items: [
            { id: "overview", label: "Overview", href: "/ecommerce/dashboard" },
            { id: "orders", label: "My orders", href: "/ecommerce/orders" },
            { id: "notifications", label: "Notifications", href: "/ecommerce/dashboard/notifications" },
            { id: "settings", label: "Settings", href: "/ecommerce/dashboard/settings" },
          ],
        }]}
        activeItemId="orders"
        sidebarTop={
          <div className="rounded-xl bg-color_1 p-3">
            <p className="text-sm font-semibold">{user?.name || "Customer"}</p>
            <p className="mt-1 break-all text-xs text-color_5">{user?.email || ""}</p>
          </div>
        }
      >
        <CustomerOrdersClient
          orders={orders}
          initialReviews={reviews}
          userId={user?.id || ""}
          customerName={user?.name || user?.email || "Customer"}
        />
      </DashboardShell>
    </EcommerceShell>
  );
}
