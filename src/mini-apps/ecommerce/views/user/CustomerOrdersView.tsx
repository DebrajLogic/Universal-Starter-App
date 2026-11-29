import { Bell, LayoutDashboard, Settings, ShoppingBag, UserRound } from "lucide-react";
import { auth, AuthSignOutButton, notify } from "@/MainApp";
import { getCustomerOrders } from "../../features/orders/orders.queries";
import { getCustomerReviews } from "../../features/reviews/reviews.queries";
import { CustomerOrdersClient } from "../../features/orders/components/CustomerOrdersClient";
import { CustomerAccountHeader } from "../../features/customer/components/CustomerAccountHeader";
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
        brandIcon={UserRound}
        eyebrow="Order history"
        title="Your orders"
        description="Track purchases, review past orders, and manage your account."
        roleLabel="Customer account"
        wrapperClassName="mt-4"
        navGroups={[{
          label: "Account",
          items: [
            { id: "overview", label: "Overview", icon: LayoutDashboard, href: "/ecommerce/dashboard" },
            { id: "orders", label: "My orders", icon: ShoppingBag, href: "/ecommerce/orders" },
            { id: "notifications", label: "Notifications", icon: Bell, href: "/ecommerce/dashboard/notifications" },
            { id: "settings", label: "Settings", icon: Settings, href: "/ecommerce/dashboard/settings" },
          ],
        }]}
        activeItemId="orders"
        sidebarTop={<CustomerAccountHeader name={user?.name || "Customer"} email={user?.email || ""} />}
        sidebarFooter={
          <AuthSignOutButton
            onError={message => notify.error(message)}
            redirectTo="/login?next=%2Fecommerce"
            className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
          />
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
