"use client";

import { useState } from "react";
import { BarChart3, FlaskConical, LayoutDashboard, MessageSquare, Package, ShoppingBag, Store } from "lucide-react";
import type { Product, Review, SavedProductPrompt } from "../../shared/types";
import type { OrderRecord } from "../../features/orders/orders.types";
import type { AnalyticsSummary } from "../../features/analytics/analytics.types";
import { AdminProductsClient } from "../../features/products/components/AdminProductsClient";
import { AdminOrdersClient } from "../../features/orders/components/AdminOrdersClient";
import { AdminReviewsClient } from "../../features/reviews/components/AdminReviewsClient";
import { AnalyticsMetricGrid } from "../../features/analytics/components/AnalyticsMetricGrid";
import { CategoryRevenueList } from "../../features/analytics/components/CategoryRevenueList";
import { BestSellerList } from "../../features/analytics/components/BestSellerList";
import { OrderStatusBreakdown } from "../../features/analytics/components/OrderStatusBreakdown";
import { money } from "../../shared/lib/formatters";
import { DashboardShell, DashboardStatCard } from "@/MainApp/ui";

type WorkspaceTab = "products" | "orders" | "reviews" | "analytics";

const NAV_ITEMS = [
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "reviews", label: "Reviews", icon: MessageSquare },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "account", label: "My account", icon: LayoutDashboard, href: "/ecommerce/dashboard" },
];

export function AdminWorkspaceClient({
  products,
  categories,
  prompts,
  orders,
  reviews,
  reviewProducts,
  analytics,
  isSuperAdmin = false,
}: {
  products: Product[];
  categories: string[];
  prompts: SavedProductPrompt[];
  orders: OrderRecord[];
  reviews: Review[];
  reviewProducts: Product[];
  analytics: AnalyticsSummary;
  isSuperAdmin?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("products");

  const metrics = [
    { id: "revenue", label: "Delivered revenue", value: money(analytics.deliveredRevenue) },
    { id: "orders", label: "Delivered orders", value: analytics.deliveredOrders.length },
    { id: "units", label: "Units sold", value: analytics.deliveredUnits },
    { id: "average", label: "Average order value", value: money(analytics.averageOrderValue) },
  ];

  return (
    <DashboardShell
      brandName="ShopCraft"
      brandSubtitle="Store workspace"
      brandIcon={Store}
      eyebrow="Store management"
      title="Admin dashboard"
      description="Manage your catalog, orders, customer feedback, and store performance."
      roleLabel="Store administrator"
      wrapperClassName="mt-4"
      navGroups={[{ label: "Workspace", items: isSuperAdmin ? [...NAV_ITEMS, { id: "dashboard-lab", label: "Dashboard Lab", icon: FlaskConical, href: "/ecommerce/admin/lab" }] : NAV_ITEMS }]}
      activeItemId={activeTab}
      onNavigate={(id) => setActiveTab(id as WorkspaceTab)}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <DashboardStatCard label="Products" value={products.length} icon={Package} />
        <DashboardStatCard label="Orders" value={orders.length} icon={ShoppingBag} />
        <DashboardStatCard label="Delivered sales" value={money(analytics.deliveredRevenue)} icon={BarChart3} />
      </div>

      <div className="mt-6 min-w-0">
        {activeTab === "products" && <AdminProductsClient initialProducts={products} initialCategories={categories} initialPrompts={prompts} />}
        {activeTab === "orders" && <AdminOrdersClient initialOrders={orders} />}
        {activeTab === "reviews" && <AdminReviewsClient initialReviews={reviews} products={reviewProducts} />}
        {activeTab === "analytics" && (
          <section className="space-y-6 py-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Store performance</p>
              <h2 className="mt-2 font-serif text-4xl">Analytics</h2>
              <p className="mt-2 text-sm text-color_5">Sales totals count delivered orders only.</p>
            </div>
            <AnalyticsMetricGrid metrics={metrics} />
            <div className="grid gap-5 lg:grid-cols-2">
              <BestSellerList items={analytics.bestSellers.map(item => ({ product: { id: item.product_id, name: item.name, description: "", category: item.category || "", price: 0, stock: 0, active: true, image: item.image }, units: item.units }))} />
              <CategoryRevenueList categories={analytics.categorySales} />
            </div>
            <OrderStatusBreakdown counts={analytics.statusCounts} />
          </section>
        )}
      </div>
    </DashboardShell>
  );
}
