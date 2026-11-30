import { Activity, BarChart3, Boxes, CalendarDays, Package, ShoppingBag, Star, Users } from "lucide-react";
import type { DashboardLabData, DashboardLabOrderStatus } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import { DashboardLabOrderStatus as EditableOrderStatus } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabOrderStatus";
import { money, dateLabel, relativeLabel, MetricCard, EmptyState, OrderItemsPreview, DataTable } from "./parts";

export function Overview({ data }: { data: DashboardLabData }) {
  return (
    <div data-component-id="SA-OVERVIEW" className="space-y-7">
      <section className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">Store performance</p><h2 className="mt-1 text-xl font-bold">Your store at a glance</h2><p className="mt-1 text-sm text-color_5">These numbers come from your Ecommerce database.</p></div>
        <div className="flex items-center gap-2 rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-xs text-color_5"><CalendarDays size={14} /> Updated {dateLabel(data.generatedAt)}</div>
      </section>
      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <div data-component-id="SA-SALES-CHART" className="rounded-2xl border border-color_3 bg-color_2 p-5">
          <div><h3 className="text-sm font-bold">Delivered sales · last 7 days</h3><p className="mt-1 text-xs text-color_5">Revenue grouped by order date.</p></div>
          <div className="mt-6 flex h-44 items-end gap-3">
            {data.dailySales.map((day) => {
              const max = Math.max(1, ...data.dailySales.map((item) => item.revenue));
              const height = day.revenue ? Math.max(5, day.revenue / max * 100) : 2;
              return <div key={day.label} data-component-id="SA-SALES-DAY-BAR" className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-md" style={{ height: height + "%", backgroundColor: "var(--dashboard-accent)" }} title={money(day.revenue)} /></div><span className="text-[10px] text-color_5">{day.label}</span></div>;
            })}
          </div>
        </div>
        <div data-component-id="SA-ORDER-STATUS-CHART" className="rounded-2xl border border-color_3 bg-color_2 p-5">
          <h3 className="text-sm font-bold">Order status</h3><p className="mt-1 text-xs text-color_5">All orders in your store.</p>
          <div className="mt-4 space-y-3">{(["placed", "processing", "shipped", "delivered", "cancelled"] as DashboardLabOrderStatus[]).map((status) => {
            const count = data.orderStatusCounts[status] || 0;
            const width = data.metrics.totalOrders ? count / data.metrics.totalOrders * 100 : 0;
            return <div key={status} data-component-id="SA-ORDER-STATUS-ITEM"><div className="flex justify-between text-xs"><span className="capitalize text-color_5">{status}</span><strong>{count}</strong></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-color_3"><div className="h-full rounded-full" style={{ width: width + "%", backgroundColor: "var(--dashboard-accent)" }} /></div></div>;
          })}</div>
        </div>
      </section>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Delivered revenue" value={money(data.metrics.deliveredRevenue)} note="Delivered orders only" icon={BarChart3} />
        <MetricCard label="Total orders" value={String(data.metrics.totalOrders)} note={data.metrics.deliveredOrders + " delivered"} icon={ShoppingBag} />
        <MetricCard label="Products" value={String(data.metrics.totalProducts)} note={data.metrics.activeProducts + " active"} icon={Package} />
        <MetricCard label="Customers with orders" value={String(data.metrics.customersWithOrders)} note="Unique customer accounts" icon={Users} />
      </section>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Average order value" value={money(data.metrics.averageOrderValue)} note="Delivered orders only" icon={Boxes} />
        <MetricCard label="Low stock" value={String(data.metrics.lowStockProducts)} note="1–5 units in stock" icon={Activity} />
        <MetricCard label="Out of stock" value={String(data.metrics.outOfStockProducts)} note="Active products" icon={Package} />
        <MetricCard label="Average rating" value={data.metrics.visibleReviews ? data.metrics.averageRating.toFixed(1) + " / 5" : "—"} note={data.metrics.visibleReviews + " visible reviews"} icon={Star} />
      </section>
      <section className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-bold">Recent orders</h3><p className="mt-1 text-xs text-color_5">Latest orders from your store.</p></div><span className="text-xs text-color_5">{data.recentOrders.length} shown</span></div>
        {data.recentOrders.length ? <DataTable><thead className="bg-color_1 text-[10px] uppercase tracking-wide text-color_5"><tr><th className="px-3 py-3">Order</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Products</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Date</th></tr></thead><tbody>{data.recentOrders.slice(0, 6).map((order) => <tr key={order.id} data-component-id="SA-RECENT-ORDER-ROW" className="border-t border-color_3 transition-colors hover:bg-color_2/70"><td className="px-3 py-3 font-semibold">#{order.id.slice(0, 8)}</td><td className="px-3 py-3">{order.customerName}</td><td className="px-3 py-3"><OrderItemsPreview items={order.items} /></td><td className="px-3 py-3 font-semibold">{money(order.total)}</td><td className="px-3 py-3"><EditableOrderStatus id={order.id} initialStatus={order.status} /></td><td className="px-3 py-3 text-color_5">{relativeLabel(order.createdAt)}</td></tr>)}</tbody></DataTable> : <EmptyState label="No orders found in the store yet." />}
      </section>
    </div>
  );
}


// ============================================================================
// STOREORDERSVIEW
// Owns the store orders content shown in the dashboard viewport.
// ============================================================================
