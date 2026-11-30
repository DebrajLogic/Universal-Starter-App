import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import { DashboardLabOrderStatus as EditableOrderStatus } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabOrderStatus";
import { EmptyState, DataTable, OrderItemsPreview, money, relativeLabel } from "./parts";

export function OrdersContent({ data }: { data: DashboardLabData }) {
  return (
    <section data-component-id="SA-ORDERS-LIST" className="space-y-4">
      <div><h2 className="text-lg font-bold">Store orders</h2><p className="mt-1 text-sm text-color_5">Review every customer order and update its status here.</p></div>
      {data.recentOrders.length ? <DataTable><thead className="bg-color_2 text-[10px] uppercase tracking-wide text-color_5"><tr><th className="px-3 py-3">Order</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Products</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Date</th></tr></thead><tbody>{data.recentOrders.map(order => <tr key={order.id} data-component-id="SA-STORE-ORDER-ROW" className="border-t border-color_3 transition-colors hover:bg-color_2/70"><td className="px-3 py-3 font-semibold">#{order.id.slice(0,8)}</td><td className="px-3 py-3">{order.customerName}</td><td className="px-3 py-3"><OrderItemsPreview items={order.items} /></td><td className="px-3 py-3 font-semibold">{money(order.total)}</td><td className="px-3 py-3"><EditableOrderStatus id={order.id} initialStatus={order.status} /></td><td className="px-3 py-3 text-color_5">{relativeLabel(order.createdAt)}</td></tr>)}</tbody></DataTable> : <EmptyState label="No orders found in the store yet." />}
    </section>
  );
}


// ============================================================================
// ANALYTICSVIEW
// Owns the analytics content shown in the dashboard viewport.
// ============================================================================
