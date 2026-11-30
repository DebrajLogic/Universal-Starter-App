"use client";

import { useSearchParams } from "next/navigation";
import {
  BarChart3, ExternalLink, FlaskConical, LayoutDashboard, MessageSquare,
  Package, ShoppingBag, Store,
} from "lucide-react";
import type { Product, Review, SavedProductPrompt } from "../../../../shared/types";
import type { OrderRecord } from "../../../../features/orders/orders.types";
import type { AnalyticsSummary } from "../../../../features/analytics/analytics.types";
import { AdminProductsClient } from "../../../../features/products/components/AdminProductsClient";
import { AdminOrdersClient } from "../../../../features/orders/components/AdminOrdersClient";
import { AdminReviewsClient } from "../../../../features/reviews/components/AdminReviewsClient";
import { AnalyticsMetricGrid } from "../../../../features/analytics/components/AnalyticsMetricGrid";
import { CategoryRevenueList } from "../../../../features/analytics/components/CategoryRevenueList";
import { BestSellerList } from "../../../../features/analytics/components/BestSellerList";
import { OrderStatusBreakdown } from "../../../../features/analytics/components/OrderStatusBreakdown";
import { money } from "../../../../shared/lib/formatters";
import { DashboardStatCard } from "@/MainApp/ui";
import { Shell as DashboardWorkspaceShell } from "@/MainApp/shared/components/dashboard";

type WorkspaceTab = "overview" | "products" | "orders" | "reviews" | "analytics";

const TAB_HREF = (tab: WorkspaceTab) => "/ecommerce/admin?tab=" + tab;
const VALID_TABS: WorkspaceTab[] = ["overview", "products", "orders", "reviews", "analytics"];

export function Workspace({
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
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeTab: WorkspaceTab = VALID_TABS.includes(requestedTab as WorkspaceTab)
    ? requestedTab as WorkspaceTab
    : "overview";

  const metrics = [
    { id: "revenue", label: "Delivered revenue", value: money(analytics.deliveredRevenue) },
    { id: "orders", label: "Delivered orders", value: analytics.deliveredOrders.length },
    { id: "units", label: "Units sold", value: analytics.deliveredUnits },
    { id: "average", label: "Average order value", value: money(analytics.averageOrderValue) },
  ];

  const workspaceLinks = [
    { id: "overview", label: "Overview", href: TAB_HREF("overview"), icon: LayoutDashboard },
    { id: "products", label: "Products", href: TAB_HREF("products"), icon: Package, badge: products.length },
    { id: "orders", label: "Orders", href: TAB_HREF("orders"), icon: ShoppingBag, badge: orders.length },
    { id: "reviews", label: "Reviews", href: TAB_HREF("reviews"), icon: MessageSquare },
    { id: "analytics", label: "Analytics", href: TAB_HREF("analytics"), icon: BarChart3 },
  ];

  const navGroups = [
    { label: "Store", items: workspaceLinks },
    {
      label: "More",
      items: [
        { id: "storefront", label: "View storefront", href: "/ecommerce", icon: ExternalLink },
        { id: "account", label: "My account", href: "/ecommerce/dashboard", icon: LayoutDashboard },
      ],
    },
    ...(isSuperAdmin ? [{
      label: "Developer",
      items: [{ id: "developer-shell", label: "Developer Shell", href: "/ecommerce/admin/dashboard?tab=playground", icon: FlaskConical }],
    }] : []),
  ];

  const overview = (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-color_5">Store performance</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight">Your store at a glance</h2>
        <p className="mt-1 text-sm text-color_5">A live view of your products, orders, and sales.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard label="Products" value={products.length} icon={Package} />
        <DashboardStatCard label="Orders" value={orders.length} icon={ShoppingBag} />
        <DashboardStatCard label="Delivered sales" value={money(analytics.deliveredRevenue)} icon={BarChart3} />
        <DashboardStatCard label="Customer reviews" value={reviews.length} icon={MessageSquare} />
      </div>

      <section className="space-y-5 rounded-2xl border border-color_3 bg-color_2 p-5">
        <div>
          <h3 className="text-sm font-bold">Sales summary</h3>
          <p className="mt-1 text-xs text-color_5">Revenue counts delivered orders only.</p>
        </div>
        <AnalyticsMetricGrid metrics={metrics} />
        <div className="grid gap-5 lg:grid-cols-2">
          <BestSellerList items={analytics.bestSellers.map(item => ({ product: { id: item.product_id, name: item.name, description: "", category: item.category || "", price: 0, stock: 0, active: true, image: item.image }, units: item.units }))} />
          <CategoryRevenueList categories={analytics.categorySales} />
        </div>
        <OrderStatusBreakdown counts={analytics.statusCounts} />
      </section>
    </section>
  );

  const titleMap: Record<WorkspaceTab, string> = {
    overview: "Store overview",
    products: "Products",
    orders: "Orders",
    reviews: "Customer reviews",
    analytics: "Analytics",
  };

  return (
    <DashboardWorkspaceShell
      brandName="ShopCraft"
      isSuperAdmin={isSuperAdmin}
      brandSubtitle="Store workspace"
      brandIcon={Store}
      eyebrow="Store management"
      title={titleMap[activeTab]}
      description="Manage your catalog, orders, customer feedback, and store performance."
      navGroups={navGroups}
      headerActions={
        <span className="hidden items-center rounded-lg bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-600 sm:inline-flex">
          Store data connected
        </span>
      }
      sidebarFooter={
        <div className="rounded-lg bg-color_1 px-3 py-2">
          <p className="text-xs font-semibold">Store administrator</p>
          <p className="mt-1 text-[10px] text-color_5">ShopCraft workspace</p>
        </div>
      }
      footerSlot={
        <div className="flex items-center justify-between gap-3">
          <span>ShopCraft · Store workspace</span>
          <span>Changes save through the store tools</span>
        </div>
      }
      heightMode="parent"
      features={{ breadcrumbs: false, rightDrawer: false, banner: false }}
    >
      <div className="min-w-0">
        {activeTab === "overview" && overview}
        {activeTab === "products" && <AdminProductsClient initialProducts={products} initialCategories={categories} initialPrompts={prompts} />}
        {activeTab === "orders" && <AdminOrdersClient initialOrders={orders} />}
        {activeTab === "reviews" && <AdminReviewsClient initialReviews={reviews} products={reviewProducts} />}
        {activeTab === "analytics" && (
          <section className="space-y-6 py-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-color_5">Store performance</p>
              <h2 className="mt-2 text-2xl font-bold">Analytics</h2>
              <p className="mt-1 text-sm text-color_5">Sales totals count delivered orders only.</p>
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
    </DashboardWorkspaceShell>
  );
}
