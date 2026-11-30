import Link from "next/link";
import { auth } from "@/MainApp/server";
import { notifications } from "@/shared/notifications";
import { getCustomerOrders } from "../../features/orders/orders.queries";
import { getCustomerReviews } from "../../features/reviews/reviews.queries";
import { CustomerAccountClient } from "../../features/customer/components/CustomerAccountClient";
import { EmptyState } from "../../shared/components/EmptyState";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function CustomerDashboardView({ tab = "overview", slug = [] }: { tab?: "overview" | "notifications" | "settings"; slug?: string[] }) {
  const user = await auth.getCurrentUser();
  if (!user) return <EcommerceShell slug={slug}><EmptyState title="Sign in to view your account" description="Your orders and account details live here." action={<Link href="/login?next=%2Fecommerce%2Fdashboard" className="underline">Sign in</Link>} /></EcommerceShell>;
  const [orders, reviews, accountNotifications] = await Promise.all([
    getCustomerOrders(), getCustomerReviews(), notifications.getForUser(user.id),
  ]);
  return <EcommerceShell slug={slug} activeTitle="Customer dashboard" showDashboardFooter><CustomerAccountClient user={user} orders={orders} reviews={reviews} initialNotifications={accountNotifications} tab={tab} /></EcommerceShell>;
}
