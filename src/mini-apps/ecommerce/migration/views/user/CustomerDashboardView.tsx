import Link from "next/link";
import { auth } from "@/MainApp/server";
import { getCustomerOrders } from "../../features/orders/orders.queries";
import { CustomerAccountHeader } from "../../features/customer/components/CustomerAccountHeader";
import { CustomerOrderMetrics } from "../../features/customer/components/CustomerOrderMetrics";
import { RecentOrderRow } from "../../features/orders/components/RecentOrderRow";
import { EmptyState } from "../../shared/components/EmptyState";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function CustomerDashboardView() {
  const user = await auth.getCurrentUser();
  if (!user) return <EcommerceShell><EmptyState title="Sign in to view your account" description="Your orders and account details live here." action={<Link href="/login?next=%2Fecommerce%2Fdashboard" className="underline">Sign in</Link>} /></EcommerceShell>;
  const orders = await getCustomerOrders();
  return <EcommerceShell>
    <section className="py-8">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Your space</p>
      <h1 className="mt-2 font-serif text-4xl">Hello, {user.name?.split(" ")[0] || "there"}.</h1>
      <p className="mt-2 text-sm text-color_5">Your orders, all in one place.</p>
      <div className="mt-7 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-2xl bg-color_2 p-5"><CustomerAccountHeader name={user.name || "Customer"} email={user.email || ""} /></aside>
        <div className="min-w-0 space-y-7">
          <CustomerOrderMetrics orders={orders} />
          <section className="rounded-2xl bg-color_2 p-5">
            <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Recent orders</h2><Link href="/ecommerce/orders" className="text-xs underline">View all</Link></div>
            {orders.length ? <div className="mt-2">{orders.slice(0, 5).map(order => <RecentOrderRow key={order.id} order={order} dateLabel={order.created_at ? new Date(order.created_at).toLocaleDateString() : "Date unavailable"} />)}</div> : <EmptyState title="Your first order will show up here" description="Explore the store and find something you like." action={<Link href="/ecommerce" className="underline">Browse products</Link>} />}
          </section>
        </div>
      </div>
    </section>
  </EcommerceShell>;
}
