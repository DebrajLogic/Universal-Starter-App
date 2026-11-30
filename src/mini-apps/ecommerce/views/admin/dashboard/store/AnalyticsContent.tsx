import { BarChart3, Boxes, ShoppingBag } from "lucide-react";
import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import { money, MetricCard, ProductThumb } from "./parts";

export function Analytics({ data }: { data: DashboardLabData }) {
  return (
    <section data-component-id="SA-ANALYTICS" className="space-y-5">
      <div><h2 className="text-lg font-bold">Store analytics</h2><p className="mt-1 text-sm text-color_5">Sales are counted from delivered orders only, matching the existing Ecommerce analytics.</p></div>
      <div className="grid gap-3 sm:grid-cols-3"><MetricCard label="Delivered revenue" value={money(data.metrics.deliveredRevenue)} note="Completed sales" icon={BarChart3} /><MetricCard label="Average order value" value={money(data.metrics.averageOrderValue)} note="Delivered orders" icon={ShoppingBag} /><MetricCard label="Units sold" value={String(data.topProducts.reduce((sum, item) => sum + item.units, 0))} note="Across top products shown" icon={Boxes} /></div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Best-selling products</h3>{data.topProducts.length ? <div className="mt-4 space-y-4">{data.topProducts.map((item) => <div key={item.id} data-component-id="SA-ANALYTICS-PRODUCT-ROW" className="flex items-center gap-3"><ProductThumb name={item.name} image={item.image} size="h-11 w-11" /><div className="min-w-0 flex-1"><div className="flex justify-between gap-3 text-xs"><span className="truncate font-semibold">{item.name}</span><span className="shrink-0 text-color_5">{item.units} units</span></div><p className="mt-1 text-[11px] text-color_5">{money(item.revenue)} · {item.category}</p></div></div>)}</div> : <p className="mt-4 text-xs text-color_5">No delivered product sales yet.</p>}</div>
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Revenue by category</h3>{data.categorySales.length ? <div className="mt-4 space-y-4">{data.categorySales.map((item) => <div key={item.name} data-component-id="SA-ANALYTICS-CATEGORY-ROW"><div className="flex justify-between gap-3 text-xs"><span className="font-semibold">{item.name}</span><span className="text-color_5">{money(item.revenue)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-color_3"><div className="h-full rounded-full" style={{ width: (item.revenue / Math.max(1, data.categorySales[0].revenue) * 100) + "%", backgroundColor: "var(--dashboard-accent)" }} /></div></div>)}</div> : <p className="mt-4 text-xs text-color_5">No category sales yet.</p>}</div>
      </div>
    </section>
  );
}


// ============================================================================
// PRODUCTS VIEW
// Selects the right product workspace for the active product sub-tab.
// ============================================================================
