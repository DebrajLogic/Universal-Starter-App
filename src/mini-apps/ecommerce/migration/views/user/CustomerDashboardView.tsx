import Link from "next/link";
import { auth } from "@/MainApp/server";
import { notifications } from "@/shared/notifications";
import { getCustomerOrders } from "../../features/orders/orders.queries";
import { CustomerAccountClient } from "../../features/customer/components/CustomerAccountClient";
import { EmptyState } from "../../shared/components/EmptyState";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function CustomerDashboardView({ tab = "overview" }: { tab?: "overview" | "notifications" | "settings" }) {
  const user = await auth.getCurrentUser();
  if (!user) return <EcommerceShell><EmptyState title="Sign in to view your account" description="Your orders and account details live here." action={<Link href="/login?next=%2Fecommerce%2Fdashboard" className="underline">Sign in</Link>} /></EcommerceShell>;
  const [orders, accountNotifications] = await Promise.all([
    getCustomerOrders(), notifications.getForUser(user.id),
  ]);
  return <EcommerceShell breadcrumbs={[{ label: "Shop", href: "/ecommerce" }, { label: "My account" }, ...(tab !== "overview" ? [{ label: tab === "settings" ? "Settings" : "Notifications" }] : [])]}><CustomerAccountClient user={user} orders={orders} initialNotifications={accountNotifications} tab={tab} /></EcommerceShell>;
}
