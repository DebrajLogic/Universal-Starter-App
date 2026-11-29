import { getStoreAnalytics } from "../../features/analytics/analytics.queries";
import { AnalyticsMetricGrid } from "../../features/analytics/components/AnalyticsMetricGrid";
import { CategoryRevenueList } from "../../features/analytics/components/CategoryRevenueList";
import { BestSellerList } from "../../features/analytics/components/BestSellerList";
import { OrderStatusBreakdown } from "../../features/analytics/components/OrderStatusBreakdown";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { money } from "../../shared/lib/formatters";

export async function AdminAnalyticsView() {
  const analytics = await getStoreAnalytics();
  const metrics = [
    { id: "revenue", label: "Delivered revenue", value: money(analytics.deliveredRevenue) },
    { id: "orders", label: "Delivered orders", value: analytics.deliveredOrders.length },
    { id: "units", label: "Units sold", value: analytics.deliveredUnits },
    { id: "average", label: "Average order value", value: money(analytics.averageOrderValue) },
  ];
  const bestSellers = analytics.bestSellers.map(item => ({
    id: item.product_id,
    name: item.name,
    unitsSold: item.units,
    revenue: item.revenue,
  }));
  return <EcommerceShell>
    <section className="space-y-6 py-8">
      <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Store performance</p><h1 className="mt-2 font-serif text-4xl">Analytics</h1><p className="mt-2 text-sm text-color_5">Sales totals count delivered orders only.</p></div>
      <AnalyticsMetricGrid metrics={metrics} />
      <div className="grid gap-5 lg:grid-cols-2">
        <BestSellerList items={analytics.bestSellers.map(item => ({ product: { id: item.product_id, name: item.name, description: "", category: item.category || "", price: 0, stock: 0, active: true, image: item.image }, units: item.units }))} />
        <CategoryRevenueList categories={analytics.categorySales} />
      </div>
      <OrderStatusBreakdown counts={analytics.statusCounts} />
    </section>
  </EcommerceShell>;
}
