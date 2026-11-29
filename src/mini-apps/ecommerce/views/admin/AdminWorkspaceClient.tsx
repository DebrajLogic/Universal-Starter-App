"use client";

import { useState } from "react";
import { BarChart3, LayoutDashboard, MessageSquare, Package, ShoppingBag } from "lucide-react";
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

type WorkspaceTab = "products" | "orders" | "reviews" | "analytics";

const NAV_ITEMS = [
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "reviews", label: "Reviews", icon: MessageSquare },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
] as const;

export function AdminWorkspaceClient({
  products,
  categories,
  prompts,
  orders,
  reviews,
  reviewProducts,
  analytics,
}: {
  products: Product[];
  categories: string[];
  prompts: SavedProductPrompt[];
  orders: OrderRecord[];
  reviews: Review[];
  reviewProducts: Product[];
  analytics: AnalyticsSummary;
}) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("products");

  const metrics = [
    { id: "revenue", label: "Delivered revenue", value: money(analytics.deliveredRevenue) },
    { id: "orders", label: "Delivered orders", value: analytics.deliveredOrders.length },
    { id: "units", label: "Units sold", value: analytics.deliveredUnits },
    { id: "average", label: "Average order value", value: money(analytics.averageOrderValue) },
  ];

  return (
    <section className="py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Store management</p>
          <h1 className="mt-2 font-serif text-5xl">Admin dashboard</h1>
          <p className="mt-2 text-sm text-color_5">Manage your catalog and orders.</p>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800">Store administrator</span>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-color_2 p-5">
          <Package className="text-color_5" />
          <p className="mt-4 text-3xl font-semibold">{products.length}</p>
          <p className="text-xs text-color_5">Products</p>
        </div>
        <div className="rounded-2xl bg-color_2 p-5">
          <ShoppingBag className="text-color_5" />
          <p className="mt-4 text-3xl font-semibold">{orders.length}</p>
          <p className="text-xs text-color_5">Orders</p>
        </div>
        <div className="rounded-2xl bg-color_2 p-5">
          <span className="text-xl font-semibold">₹</span>
          <p className="mt-4 text-3xl font-semibold">{money(analytics.deliveredRevenue)}</p>
          <p className="text-xs text-color_5">Total sales · delivered</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-color_3 bg-color_2 p-3 shadow-sm">
          <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-color_5">Workspace</p>
          <nav className="space-y-1" aria-label="Admin workspace">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? "page" : undefined}
                className={"flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition " + (activeTab === id ? "bg-color_3 text-color_4" : "text-color_5 hover:bg-color_3")}
              >
                <Icon size={17} /> {label}
              </button>
            ))}
          </nav>
          <div className="mt-4 border-t border-color_3 px-3 pt-3">
            <a href="/ecommerce/dashboard" className="flex items-center gap-2 text-xs text-color_5 hover:text-color_4">
              <LayoutDashboard size={14} /> My account
            </a>
          </div>
        </aside>

        <div className="min-w-0">
          {activeTab === "products" && <AdminProductsClient initialProducts={products} initialCategories={categories} initialPrompts={prompts} />}
          {activeTab === "orders" && <AdminOrdersClient initialOrders={orders} />}
          {activeTab === "reviews" && <AdminReviewsClient initialReviews={reviews} products={reviewProducts} />}
          {activeTab === "analytics" && (
            <section className="space-y-6 py-8">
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
      </div>
    </section>
  );
}
