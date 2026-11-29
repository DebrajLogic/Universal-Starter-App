import Link from "next/link";
import { getStoreAnalytics } from "../../features/analytics/analytics.queries";
import { getAdminOrders } from "../../features/orders/orders.queries";
import { getAdminProducts } from "../../features/products/products.queries";
import { MetricCard } from "../../shared/components/MetricCard";
import { RecentOrderRow } from "../../features/orders/components/RecentOrderRow";
import { EmptyState } from "../../shared/components/EmptyState";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { money } from "../../shared/lib/formatters";

export async function AdminDashboardView() {
  const [analytics, orders, products] = await Promise.all([getStoreAnalytics(), getAdminOrders(), getAdminProducts()]);
  const activeProducts = products.filter(product => product.active).length;
  return <EcommerceShell>
    <section className="space-y-6 py-8">
      <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Store control</p><h1 className="mt-2 font-serif text-4xl">Admin dashboard</h1><p className="mt-2 text-sm text-color_5">A quick look at what is happening in your store.</p></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="All orders" value={orders.length} />
        <MetricCard label="Delivered revenue" value={money(analytics.deliveredRevenue)} />
        <MetricCard label="Active products" value={activeProducts} />
        <MetricCard label="Delivered units" value={analytics.deliveredUnits} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/ecommerce/admin/products" className="rounded-xl border border-color_3 p-4 text-sm font-semibold hover:bg-color_2">Manage products</Link>
        <Link href="/ecommerce/admin/orders" className="rounded-xl border border-color_3 p-4 text-sm font-semibold hover:bg-color_2">Manage orders</Link>
        <Link href="/ecommerce/admin/reviews" className="rounded-xl border border-color_3 p-4 text-sm font-semibold hover:bg-color_2">Moderate reviews</Link>
        <Link href="/ecommerce/admin/analytics" className="rounded-xl border border-color_3 p-4 text-sm font-semibold hover:bg-color_2">View analytics</Link>
      </div>
      <section className="rounded-2xl bg-color_2 p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Latest orders</h2><Link href="/ecommerce/admin/orders" className="text-xs underline">View all</Link></div>
        {orders.length ? <div className="mt-2">{orders.slice(0, 5).map(order => <RecentOrderRow key={order.id} order={order} dateLabel={order.created_at ? new Date(order.created_at).toLocaleDateString() : "Date unavailable"} />)}</div> : <EmptyState title="No orders yet" description="New customer orders will appear here." />}
      </section>
    </section>
  </EcommerceShell>;
}
