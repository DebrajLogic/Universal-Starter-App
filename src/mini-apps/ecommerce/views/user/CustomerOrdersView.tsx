import Link from "next/link";
import { auth } from "@/MainApp/server";
import { notifications } from "@/shared/notifications";
import { getCustomerOrders } from "../../features/orders/orders.queries";
import { getCustomerReviews } from "../../features/reviews/reviews.queries";
import { CustomerAccountClient } from "../../features/customer/components/CustomerAccountClient";
import { EmptyState } from "../../shared/components/EmptyState";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function CustomerOrdersView({ slug = [] }: { slug?: string[] }) {
  const [user, orders, reviews] = await Promise.all([
    auth.getCurrentUser(),
    getCustomerOrders(),
    getCustomerReviews(),
  ]);

  if (!user) {
    return (
      <EcommerceShell slug={slug}>
        <EmptyState
          title="Sign in to view your orders"
          description="Your order history and reviews live in your account."
          action={<Link href="/login?next=%2Fecommerce%2Forders" className="underline">Sign in</Link>}
        />
      </EcommerceShell>
    );
  }

  const initialNotifications = await notifications.getForUser(user.id);

  return (
    <EcommerceShell slug={slug}>
      <CustomerAccountClient
        user={user}
        orders={orders}
        reviews={reviews}
        initialNotifications={initialNotifications}
        tab="orders"
      />
    </EcommerceShell>
  );
}
