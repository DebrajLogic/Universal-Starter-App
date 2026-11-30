"use client";

import { useMemo, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity, BarChart3, Bell, Boxes, CalendarDays, CheckCircle2, ChevronDown,
  CircleHelp, ClipboardList, Code2, Command, Component, LayoutDashboard,
  Package, Search, Settings2, ShoppingBag, Star, Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Shell, type DashboardFeatures } from "./Shell";
import { AppChromeSwitches } from "../AppChromeSwitches";
import type { DashboardLabData, DashboardLabOrderStatus } from "./types";
import { DashboardLabOrderStatus as EditableOrderStatus } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabOrderStatus";
import { DashboardLabProductsManager } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabProductsManager";
import { DashboardLabReviewsManager } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabReviewsManager";
import { DashboardLabBulkProducts } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabBulkProducts";
import { DashboardLabCategoriesManager } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabCategoriesManager";
import { AccountSecurity } from "@/AUTH/components/AccountSecurity";
import { ThemeStudio } from "@/shared/themes/ThemeStudio";
import { notifications } from "@/shared/notifications";
import { notify } from "@/shared/plugins/toast/ToastPlugin";
import { CustomerNotificationList } from "@/mini-apps/ecommerce/features/customer/components/CustomerNotificationList";

type DashboardTab =
  | "overview" | "products" | "store-orders" | "reviews" | "analytics"
  | "account-overview" | "account-orders" | "account-notifications" | "account-settings"
  | "developer-shell" | "developer-components" | "developer-navigation";

type LabSubTab = { id: string; label: string; value: string; href: string };

const route = (tab: DashboardTab, subtab: string) =>
  "/ecommerce/admin/dashboard?tab=" + tab + "&subtab=" + subtab;

const navGroups = [
  {
    label: "Store",
    items: [
      { id: "overview", label: "Overview", href: route("overview", "overview-main"), icon: LayoutDashboard },
      { id: "products", label: "Products", href: route("products", "products-list"), icon: Package },
      { id: "store-orders", label: "Orders", href: route("store-orders", "store-orders-all"), icon: ClipboardList },
      { id: "reviews", label: "Reviews", href: route("reviews", "reviews-all"), icon: Star },
      { id: "analytics", label: "Analytics", href: route("analytics", "analytics-main"), icon: BarChart3 },
    ],
  },
  {
    label: "My Account",
    items: [
      { id: "account-overview", label: "Overview", href: route("account-overview", "account-overview-main"), icon: LayoutDashboard },
      { id: "account-orders", label: "My Orders", href: route("account-orders", "orders-all"), icon: ClipboardList },
      { id: "account-notifications", label: "Notifications", href: route("account-notifications", "notifications-all"), icon: Bell },
      { id: "account-settings", label: "Settings", href: route("account-settings", "settings-general"), icon: Settings2 },
    ],
  },
  {
    label: "Developer",
    items: [
      { id: "developer-shell", label: "Shell", href: route("developer-shell", "shell-main"), icon: Code2 },
      { id: "developer-components", label: "Components", href: route("developer-components", "components-main"), icon: Component },
      { id: "developer-navigation", label: "Navigation", href: route("developer-navigation", "navigation-main"), icon: Boxes },
    ],
  },
];

function getSubTabs(tab: DashboardTab): LabSubTab[] {
  const make = (id: string, label: string, value: string): LabSubTab => ({
    id, label, value, href: route(tab, value),
  });

  switch (tab) {
    case "overview": return [make("overview-main", "Overview", "overview-main")];
    case "store-orders": return [make("store-orders-all", "All orders", "store-orders-all")];
    case "products": return [
      make("products-list", "Products", "products-list"),
      make("products-add", "Add Single", "products-add"),
      make("products-bulk", "Add in Bulk", "products-bulk"),
      make("products-categories", "Categories", "products-categories"),
      make("products-inventory", "Inventory", "products-inventory"),
    ];
    case "reviews": return [
      make("reviews-all", "All Reviews", "reviews-all"),
      make("reviews-visible", "Visible", "reviews-visible"),
      make("reviews-hidden", "Hidden", "reviews-hidden"),
    ];
    case "analytics": return [make("analytics-main", "Analytics", "analytics-main")];
    case "account-overview": return [make("account-overview-main", "Overview", "account-overview-main")];
    case "account-orders": return [make("orders-all", "All orders", "orders-all"), make("orders-active", "In progress", "orders-active"), make("orders-completed", "Completed", "orders-completed")];
    case "account-notifications": return [make("notifications-all", "All notifications", "notifications-all"), make("notifications-unread", "Unread", "notifications-unread")];
    case "account-settings": return [
      make("settings-general", "General", "settings-general"),
      make("settings-appearance", "Appearance", "settings-appearance"),
      make("settings-security", "Security", "settings-security"),
      make("settings-notifications", "Notifications", "settings-notifications"),
    ];
    case "developer-shell": return [make("shell-main", "Shell Playground", "shell-main")];
    case "developer-components": return [make("components-ui", "UI Elements", "components-ui"), make("components-feedback", "Feedback", "components-feedback"), make("components-data", "Data Display", "components-data")];
    case "developer-navigation": return [make("navigation-sidebar", "Sidebar", "navigation-sidebar"), make("navigation-tabs", "Sub-tabs", "navigation-tabs"), make("navigation-routes", "Routes", "navigation-routes")];
  }
}

const testCases: Array<{ key: keyof DashboardFeatures; label: string }> = [
  { key: "sidebar", label: "Sidebar" },
  { key: "navigation", label: "Navigation" },
  { key: "header", label: "Header" },
  { key: "subTabs", label: "Sub-tabs" },
  { key: "rightDrawer", label: "Right drawer" },
  { key: "footer", label: "Footer" },
  { key: "mobileDrawer", label: "Mobile drawer" },
  { key: "collapsibleSidebar", label: "Collapsible sidebar" },
  { key: "search", label: "Search slot" },
  { key: "headerActions", label: "Header actions" },
  { key: "sidebarTop", label: "Sidebar top slot" },
  { key: "sidebarFooter", label: "Sidebar footer slot" },
  { key: "banner", label: "Banner slot" },
];

const money = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(amount);

function dateLabel(value: string) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  }).format(date);
}

function relativeLabel(value: string) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return days + " days ago";
  return dateLabel(value);
}

function MetricCard({ label, value, note, icon: Icon }: {
  label: string; value: string; note: string; icon: LucideIcon;
}) {
  return (
    <article data-component-id={"SA-METRIC-CARD-" + label.toUpperCase().replace(/[^A-Z0-9]+/g, "-")} className="rounded-2xl border border-color_3 bg-color_2 p-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-color_1 text-color_6"><Icon size={17} /></span>
      <p className="mt-4 text-xs text-color_5">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 text-[11px] text-color_5">{note}</p>
    </article>
  );
}

function EmptyState({ label }: { label: string }) {
  return <div className="rounded-xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">{label}</div>;
}

function OrderItemsPreview({ items }: { items: Array<{ name: string; image: string; quantity: number }> }) {
  const visible = items.slice(0, 3);
  return <div className="flex items-center gap-1.5">{visible.map((item, index) => <div key={item.name + index} className="h-8 w-8 overflow-hidden rounded-md border border-color_3 bg-color_1" title={item.name + " × " + item.quantity}>{item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-[9px] font-bold text-color_5">{item.name.slice(0,1)}</span>}</div>)}{items.length > 3 && <span className="text-[10px] font-semibold text-color_5">+{items.length - 3}</span>}{!items.length && <span className="text-xs text-color_5">No items</span>}</div>;
}

function ProductThumb({ name, image, size = "h-10 w-10" }: { name: string; image?: string; size?: string }) {
  return image
    ? <div className={size + " shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_3"}><img src={image} alt={name} className="h-full w-full object-cover" /></div>
    : <div className={size + " flex shrink-0 items-center justify-center rounded-lg border border-color_3 bg-color_3 text-xs font-bold text-color_5"}>{name.slice(0, 1).toUpperCase()}</div>;
}

function DataTable({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return <div className="overflow-x-auto rounded-xl border border-color_3"><table className={"w-full min-w-[620px] text-left text-xs " + (compact ? "[&_td]:py-2" : "")}>{children}</table></div>;
}



// ============================================================================
// OVERVIEWVIEW
// Owns the overview content shown in the dashboard viewport.
// ============================================================================
function OverviewView({ data }: { data: DashboardLabData }) {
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
function StoreOrdersView({ data }: { data: DashboardLabData }) {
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
function AnalyticsView({ data }: { data: DashboardLabData }) {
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
function ProductsView({ data, activeSubTab }: { data: DashboardLabData; activeSubTab?: string }) {
  return (activeSubTab === "products-bulk" ? (
    <DashboardLabBulkProducts />
  ) : activeSubTab === "products-list" || activeSubTab === "products-add" ? (
    <DashboardLabProductsManager
      key={activeSubTab}
      initialProducts={data.products}
      initialMode={activeSubTab === "products-add" ? "add" : "list"}
    />
  ) : activeSubTab === "products-categories" ? (
    <DashboardLabCategoriesManager categories={data.categories} products={data.products} />
  ) : (
    <section data-component-id="SA-PRODUCTS-INVENTORY" className="space-y-4">
      <div><h2 className="text-lg font-bold">Inventory</h2><p className="mt-1 text-sm text-color_5">Stock levels across your product catalog.</p></div>
      {data.products.length ? <DataTable><thead className="bg-color_2 text-[10px] uppercase tracking-wide text-color_5"><tr><th className="px-3 py-3">Product</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Stock status</th><th className="px-3 py-3">Visibility</th></tr></thead><tbody>{[...data.products].sort((a,b)=>a.stock-b.stock).map(product=><tr key={product.id} data-component-id="SA-INVENTORY-ROW" className="border-t border-color_3"><td className="px-3 py-3"><div className="flex items-center gap-2"><ProductThumb name={product.name} image={product.image}/><span className="font-semibold">{product.name}</span></div></td><td className="px-3 py-3 text-color_5">{product.category}</td><td className="px-3 py-3 font-semibold">{product.stock}</td><td className="px-3 py-3"><span className={"rounded-full px-2 py-1 text-[10px] font-semibold "+(product.stock===0?"bg-red-500/10 text-red-600":product.stock<=5?"bg-amber-500/10 text-amber-600":"bg-emerald-500/10 text-emerald-600")}>{product.stock===0?"Out of stock":product.stock<=5?"Low stock":"In stock"}</span></td><td className="px-3 py-3 text-color_5">{product.active?"Active":"Hidden"}</td></tr>)}</tbody></DataTable> : <EmptyState label="No products found in the catalog." />}
    </section>
  ));
}


// ============================================================================
// ACCOUNT VIEW
// Renders account overview, orders, notifications, and settings.
// State and server actions stay in the parent dashboard controller.
// ============================================================================
type AccountViewProps = {
  data: DashboardLabData;
  activeTab: DashboardTab;
  activeSubTab?: string;
  accountLabels: Record<DashboardTab, string>;
  accountOrders: DashboardLabData["accountOrders"];
  visibleNotifications: DashboardLabData["accountNotifications"];
  unreadNotificationCount: number;
  savedAddresses: string[];
  expandedOrderId: string | null;
  setExpandedOrderId: Dispatch<SetStateAction<string | null>>;
  compactRows: boolean;
  emailUpdates: boolean;
  setEmailUpdates: Dispatch<SetStateAction<boolean>>;
  orderAlerts: boolean;
  setOrderAlerts: Dispatch<SetStateAction<boolean>>;
  markAccountNotificationRead: (id: string) => Promise<void>;
  removeAccountNotification: (id: string) => Promise<void>;
};

function AccountView(props: AccountViewProps) {
  const {
    data, activeTab, activeSubTab, accountLabels, accountOrders,
    visibleNotifications, unreadNotificationCount, savedAddresses,
    expandedOrderId, setExpandedOrderId, compactRows,
    emailUpdates, setEmailUpdates, orderAlerts, setOrderAlerts,
    markAccountNotificationRead, removeAccountNotification,
  } = props;
  return (
    <section data-component-id="SA-MY-ACCOUNT" className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">My Account</p>
        <h2 className="mt-1 text-lg font-bold">{accountLabels[activeTab]}</h2>
        <p className="mt-1 text-sm text-color_5">Your account details and store activity, all in one place.</p>
      </div>

      {activeTab === "account-overview" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(240px,0.8fr)]">
          <article data-component-id="SA-ACCOUNT-PROFILE-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
            <div className="flex items-center gap-4 border-b border-color_3 pb-5">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-color_6 text-lg font-bold text-white">
                {data.currentUser.name.split(/\s+/).map(part => part[0] || "").slice(0, 2).join("").toUpperCase()}
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-bold">{data.currentUser.name}</h3>
                <p className="mt-1 truncate text-sm text-color_5">{data.currentUser.email}</p>
                <span className="mt-2 inline-flex rounded-full bg-color_3 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide">{data.currentUser.role.replace("_", " ")}</span>
              </div>
            </div>
            <div className="grid gap-4 pt-5 sm:grid-cols-2">
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Full name</p><p className="mt-1 text-sm font-semibold">{data.currentUser.name}</p></div>
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Email address</p><p className="mt-1 break-all text-sm font-semibold">{data.currentUser.email}</p></div>
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Account role</p><p className="mt-1 text-sm font-semibold capitalize">{data.currentUser.role.replace("_", " ")}</p></div>
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Orders placed</p><p className="mt-1 text-sm font-semibold">{data.accountOrders.length}</p></div>
            </div>
          </article>
          <article data-component-id="SA-ACCOUNT-SNAPSHOT-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <h3 className="text-sm font-bold">Account snapshot</h3>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">Total orders</span><strong className="text-lg">{data.accountOrders.length}</strong></div>
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">In progress</span><strong className="text-lg">{data.accountOrders.filter(order => ["placed", "processing", "shipped"].includes(order.status)).length}</strong></div>
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">Saved addresses</span><strong className="text-lg">{savedAddresses.length}</strong></div>
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">Unread notifications</span><strong className="text-lg">{unreadNotificationCount}</strong></div>
            </div>
          </article>
        </div>
      )}

      {activeTab === "account-orders" && (
        <div data-component-id="SA-MY-ORDERS-LIST" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-color_5">{accountOrders.length} {accountOrders.length === 1 ? "order" : "orders"} in this view</p>
            <span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-semibold">{activeSubTab === "orders-active" ? "In progress" : activeSubTab === "orders-completed" ? "Completed" : "All orders"}</span>
          </div>
          {accountOrders.length ? accountOrders.map((order) => {
            const expanded = expandedOrderId === order.id;
            return (
              <article key={order.id} data-component-id="SA-CUSTOMER-ORDER-CARD" className={"overflow-hidden rounded-2xl border transition " + (expanded ? "border-color_6/50 bg-color_2" : "border-color_3 bg-color_2/60")}>
                <button type="button" onClick={() => setExpandedOrderId((current) => current === order.id ? null : order.id)} aria-expanded={expanded} className={"flex w-full flex-wrap items-center justify-between gap-3 text-left " + (compactRows ? "p-3" : "p-4 sm:p-5")}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Order #{order.id.slice(0, 8)}</p>
                    <p className="mt-1 text-xs text-color_5">{dateLabel(order.createdAt)} · {order.itemCount} {order.itemCount === 1 ? "item" : "items"}</p>
                    <div className="mt-3 flex items-center gap-2">
                      {order.items.slice(0, 3).map((item, index) => <ProductThumb key={item.name + index} name={item.name} image={item.image} size="h-10 w-10" />)}
                      {order.items.length > 3 && <span className="text-xs text-color_5">+{order.items.length - 3} more</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right"><p className="text-sm font-bold">{money(order.total)}</p><span className="mt-1 inline-flex rounded-full bg-color_3 px-2.5 py-1 text-[10px] font-semibold capitalize text-color_5">{order.status}</span></div>
                    <ChevronDown size={17} className={"text-color_5 transition-transform " + (expanded ? "rotate-180" : "")} />
                  </div>
                </button>
                {expanded && (
                  <div className="border-t border-color_3 px-4 py-4 sm:px-5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-color_5">Items in this order</h3>
                    <div className="mt-3 divide-y divide-color_3">
                      {order.items.map((item, index) => <div key={item.name + index} className="flex items-center gap-3 py-3">
                        <ProductThumb name={item.name} image={item.image} size="h-12 w-12" />
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.name}</p><p className="mt-1 text-xs text-color_5">{item.quantity} × {money(item.price)}</p></div>
                        <strong className="text-sm">{money(item.quantity * item.price)}</strong>
                      </div>)}
                    </div>
                    <div className="mt-3 space-y-2 border-t border-color_3 pt-3 text-sm">
                      <div className="flex justify-between"><span className="text-color_5">Subtotal</span><span>{money(order.subtotal)}</span></div>
                      <div className="flex justify-between"><span className="text-color_5">Shipping</span><span>{order.shipping ? money(order.shipping) : "Free"}</span></div>
                      <div className="flex justify-between font-bold"><span>Total</span><span>{money(order.total)}</span></div>
                    </div>
                    {order.address && <div className="mt-4 border-t border-color_3 pt-3"><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Delivery address</p><p className="mt-2 whitespace-pre-line text-sm leading-6">{order.address}</p></div>}
                  </div>
                )}
              </article>
            );
          }) : <EmptyState label="No orders match this view yet." />}
        </div>
      )}

      {activeTab === "account-notifications" && (
        <div data-component-id="SA-NOTIFICATIONS-LIST" className="rounded-2xl border border-color_3 bg-color_2 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3"><div><h3 className="text-sm font-bold">Your notifications</h3><p className="mt-1 text-xs text-color_5">{unreadNotificationCount} unread messages</p></div><span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-semibold">{visibleNotifications.length} shown</span></div>
          <CustomerNotificationList
            notifications={visibleNotifications}
            onMarkRead={(id) => void markAccountNotificationRead(id)}
            onDelete={(id) => void removeAccountNotification(id)}
            renderLink={(href) => <Link href={href} className="mt-2 inline-block text-xs font-semibold text-color_6 underline">Open</Link>}
          />
        </div>
      )}

      {activeTab === "account-settings" && activeSubTab === "settings-general" && (
        <div data-component-id="SA-GENERAL-PREFERENCES" className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5">
          <h3 className="text-sm font-bold">General preferences</h3><p className="mt-1 text-xs text-color_5">Choose how information appears in your dashboard.</p>
          <div className="mt-4 divide-y divide-color_3">
            <label className="flex items-center justify-between gap-4 py-4"><span><strong className="block text-sm">Compact data rows</strong><span className="mt-1 block text-xs text-color_5">Use tighter spacing in list views.</span></span><input type="checkbox" checked={compactRows} onChange={event => setCompactRows(event.target.checked)} className="h-4 w-4 accent-[var(--color-color_6)]"/></label>
          </div>
        </div>
      )}
      {activeTab === "account-settings" && activeSubTab === "settings-appearance" && <div data-component-id="SA-APPEARANCE-SETTINGS"><ThemeStudio /></div>}
      {activeTab === "account-settings" && activeSubTab === "settings-security" && (
        <div data-component-id="SA-ACCOUNT-SECURITY"><AccountSecurity
          redirectTo="/login"
          onNotice={(type, message) => type === "success" ? notify.success(message) : notify.error(message)}
        /></div>
      )}
      {activeTab === "account-settings" && activeSubTab === "settings-notifications" && (
        <div data-component-id="SA-NOTIFICATION-PREFERENCES" className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5">
          <h3 className="text-sm font-bold">Notification preferences</h3><p className="mt-1 text-xs text-color_5">Preview these notification preferences. They do not change server notification delivery yet.</p>
          <div className="mt-4 divide-y divide-color_3">
            <label className="flex items-center justify-between gap-4 py-4"><span><strong className="block text-sm">Store updates</strong><span className="mt-1 block text-xs text-color_5">News and product updates.</span></span><input type="checkbox" checked={emailUpdates} onChange={event => setEmailUpdates(event.target.checked)} className="h-4 w-4 accent-[var(--color-color_6)]"/></label>
            <label className="flex items-center justify-between gap-4 py-4"><span><strong className="block text-sm">Order alerts</strong><span className="mt-1 block text-xs text-color_5">Changes to your orders.</span></span><input type="checkbox" checked={orderAlerts} onChange={event => setOrderAlerts(event.target.checked)} className="h-4 w-4 accent-[var(--color-color_6)]"/></label>
          </div>
        </div>
      )}
    </section>
  );
}


// ============================================================================
// DEVELOPERVIEW
// Renders one focused workspace inside the dashboard main viewport.
// ============================================================================
type DeveloperViewProps = {
  activeTab: DashboardTab;
  activeSubTab?: string;
  accountLabels: Record<DashboardTab, string>;
  data: DashboardLabData;
  navGroups: typeof navGroups;
  subTabs: LabSubTab[];
};
function DeveloperView(props: DeveloperViewProps) {
  const { activeTab, activeSubTab, accountLabels, data, navGroups, subTabs } = props;
  return (
    <section data-component-id="SA-DEVELOPER-WORKSPACE" className="space-y-5">
      <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">Developer workspace</p><h2 className="mt-1 text-lg font-bold">{accountLabels[activeTab]}</h2><p className="mt-1 text-sm text-color_5">A live preview of the building blocks and navigation patterns used in this workspace.</p></div>
      {activeTab === "developer-components" && activeSubTab === "components-ui" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <article data-component-id="SA-UI-BUTTONS-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Buttons</h3><p className="mt-1 text-xs text-color_5">Primary, secondary, and quiet actions.</p><div className="mt-4 flex flex-wrap gap-2"><button className="rounded-lg bg-color_6 px-4 py-2.5 text-xs font-semibold text-white">Primary action</button><button className="rounded-lg border border-color_3 px-4 py-2.5 text-xs font-semibold">Secondary</button><button className="rounded-lg px-4 py-2.5 text-xs font-semibold text-color_5 hover:bg-color_1">Quiet action</button></div></article>
          <article data-component-id="SA-UI-STATUS-BADGES-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Status badges</h3><p className="mt-1 text-xs text-color_5">Small labels make state easy to scan.</p><div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600">Active</span><span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600">Pending</span><span className="rounded-full bg-color_3 px-3 py-1.5 text-xs font-semibold text-color_5">Draft</span><span className="rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600">Blocked</span></div></article>
          <MetricCard label="Metric card" value="1,248" note="Reusable dashboard stat" icon={Activity}/>
          <article data-component-id="SA-UI-FORM-FIELDS-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Form fields</h3><label className="mt-3 block text-xs font-semibold">Store name<input defaultValue="ShopCraft" className="mt-1 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal"/></label></article>
        </div>
      )}
      {activeTab === "developer-components" && activeSubTab === "components-feedback" && (
        <div className="max-w-2xl space-y-3"><div data-component-id="SA-FEEDBACK-SUCCESS" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4"><p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Changes saved</p><p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-300/80">Your settings are up to date.</p></div><div data-component-id="SA-FEEDBACK-WARNING" className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4"><p className="text-sm font-semibold text-amber-700 dark:text-amber-300">Needs attention</p><p className="mt-1 text-xs text-amber-700/80 dark:text-amber-300/80">A few products have low stock.</p></div><div data-component-id="SA-FEEDBACK-ERROR" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4"><p className="text-sm font-semibold text-red-700 dark:text-red-300">Something went wrong</p><p className="mt-1 text-xs text-red-700/80 dark:text-red-300/80">The action could not be completed. Try again.</p></div></div>
      )}
      {activeTab === "developer-components" && activeSubTab === "components-data" && (
        <div className="space-y-4"><div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Data rows</h3><div className="mt-3 divide-y divide-color_3">{[{label:"Products",value:data.metrics.totalProducts},{label:"Orders",value:data.metrics.totalOrders},{label:"Visible reviews",value:data.metrics.visibleReviews}].map(item=><div key={item.label} data-component-id="SA-DEVELOPER-DATA-ROW" className="flex items-center justify-between py-3 text-sm"><span className="text-color_5">{item.label}</span><strong>{item.value}</strong></div>)}</div></div><EmptyState label="This is the empty-state component used when a list has no records."/></div>
      )}
      {activeTab === "developer-navigation" && activeSubTab === "navigation-sidebar" && (
        <div className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Sidebar groups</h3><div className="mt-4 space-y-5">{navGroups.map(group=><div key={group.label}><p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-color_5">{group.label}</p><div className="grid gap-2 sm:grid-cols-2">{group.items.map(item=>{const Icon=item.icon;return <Link key={item.id} href={item.href} className="flex items-center gap-3 rounded-xl border border-color_3 px-3 py-3 text-xs font-semibold hover:bg-color_1">{Icon&&<Icon size={16} />}{item.label}<span className="ml-auto text-color_5">Open</span></Link>})}</div></div>)}</div></div>
      )}
      {activeTab === "developer-navigation" && activeSubTab === "navigation-tabs" && (
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Contextual sub-tabs</h3><p className="mt-1 text-xs text-color_5">The top row changes based on the active sidebar section.</p><div className="mt-4 flex flex-wrap gap-2">{subTabs.map(tab=><Link key={tab.id} href={tab.href} className={"rounded-lg border px-3 py-2 text-xs font-semibold "+(tab.value===activeSubTab?"border-color_6 bg-color_1":"border-color_3 hover:bg-color_1")}>{tab.label}</Link>)}</div></div>
      )}
      {activeTab === "developer-navigation" && activeSubTab === "navigation-routes" && (
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Route map</h3><p className="mt-1 text-xs text-color_5">Each destination keeps the main tab and sub-tab in the URL.</p><div className="mt-4 space-y-2">{navGroups.flatMap(group=>group.items).map(item=><div key={item.id} data-component-id="SA-NAVIGATION-ROUTE-ROW" className="flex flex-col gap-1 rounded-lg bg-color_1 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"><span className="text-xs font-semibold">{item.label}</span><code className="break-all text-[10px] text-color_5">{item.href}</code></div>)}</div></div>
      )}
    </section>
  );
}


// ============================================================================
// SHELLPLAYGROUNDVIEW
// Renders one focused workspace inside the dashboard main viewport.
// ============================================================================
type ShellPlaygroundViewProps = {
  features: DashboardFeatures;
  enabledCount: number;
  toggleFeature: (key: keyof DashboardFeatures) => void;
  setAccent: Dispatch<SetStateAction<string>>;
  showBanner: boolean;
  setShowBanner: Dispatch<SetStateAction<boolean>>;
  showSidebarTop: boolean;
  setShowSidebarTop: Dispatch<SetStateAction<boolean>>;
  showSearch: boolean;
  setShowSearch: Dispatch<SetStateAction<boolean>>;
};
function ShellPlaygroundView(props: ShellPlaygroundViewProps) {
  const { features, enabledCount, toggleFeature, setAccent, showBanner, setShowBanner, showSidebarTop, setShowSidebarTop, showSearch, setShowSearch } = props;
  return (
    <section data-component-id="SA-SHELL-PLAYGROUND" className="space-y-5">
      <div><h2 className="text-lg font-bold">Shell props playground</h2><p className="mt-1 text-sm text-color_5">Switch shared shell features on and off. The store data stays loaded.</p></div>
      <div data-component-id="SA-SHELL-FEATURES-PANEL" className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-bold">Optional features</h3><p className="mt-1 text-xs text-color_5">Test each region without changing the dashboard code.</p></div><span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-bold">{enabledCount} enabled</span></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{testCases.map((item) => <button key={item.key} type="button" aria-pressed={!!features[item.key]} onClick={() => toggleFeature(item.key)} className={"flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition " + (features[item.key] ? "border-color_6 bg-color_1" : "border-color_3 bg-color_1/40 text-color_5")}>{item.label}<span className={"h-2 w-2 rounded-full " + (features[item.key] ? "bg-emerald-500" : "bg-color_3")} /></button>)}<AppChromeSwitches /></div>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-color_3 pt-4"><span className="text-xs font-semibold">Brand accent</span>{["var(--color-color_6)", "#2563eb", "#0f766e", "#c2410c", "#7c3aed"].map((color) => <button key={color} type="button" aria-label={"Set accent " + color} onClick={() => setAccent(color)} className="h-7 w-7 rounded-full border-2 border-color_3" style={{ backgroundColor: color }} />)}<button type="button" onClick={() => setShowBanner((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showBanner ? "Hide" : "Show"} banner slot</button><button type="button" onClick={() => setShowSidebarTop((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSidebarTop ? "Hide" : "Show"} sidebar top</button><button type="button" onClick={() => setShowSearch((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSearch ? "Hide" : "Show"} search</button></div>
      </div>
      <div data-component-id="SA-SHELL-DATA-SOURCE" className="rounded-xl border border-dashed border-color_3 p-5"><div className="flex items-start gap-3"><CircleHelp size={17} className="mt-0.5 shrink-0 text-color_5" /><div><h3 className="text-sm font-bold">Data source</h3><p className="mt-1 text-xs leading-5 text-color_5">The dashboard reads Ecommerce products, orders, and reviews. Product edits and order status changes save to the live collections. Shell feature switches only change this browser view.</p></div></div></div>
    </section>
  );
}
export type PlaygroundProps = { data: DashboardLabData };

export function Playground({ data }: PlaygroundProps) {
  const searchParams = useSearchParams();
  const validTabs: DashboardTab[] = [
    "overview", "products", "store-orders", "reviews", "analytics",
    "account-overview", "account-orders", "account-notifications", "account-settings",
    "developer-shell", "developer-components", "developer-navigation",
  ];
  const requestedTab = searchParams.get("tab") as DashboardTab | null;
  const activeTab: DashboardTab = requestedTab && validTabs.includes(requestedTab) ? requestedTab : "overview";
  const subTabs = getSubTabs(activeTab);
  const requestedSubTab = searchParams.get("subtab");
  const activeSubTab = subTabs.some((tab) => tab.value === requestedSubTab)
    ? requestedSubTab!
    : subTabs[0]?.value;
  const [features, setFeatures] = useState<DashboardFeatures>({
    sidebar: true, navigation: true, header: true, subTabs: true, rightDrawer: true,
    footer: true, mobileDrawer: true, collapsibleSidebar: false, search: true,
    headerActions: true, sidebarTop: true, sidebarFooter: true, banner: true,
  });
  const [accent, setAccent] = useState("var(--color-color_6)");
  const [showBanner, setShowBanner] = useState(true);
  const [showSidebarTop, setShowSidebarTop] = useState(true);
  const [showSearch, setShowSearch] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [compactRows, setCompactRows] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [accountNotifications, setAccountNotifications] = useState(data.accountNotifications);
  const unreadNotificationCount = accountNotifications.filter((item) => !item.read_at).length;
  const enabledCount = useMemo(() => Object.values(features).filter(Boolean).length, [features]);

  function toggleFeature(key: keyof DashboardFeatures) {
    setFeatures((current) => ({ ...current, [key]: !current[key] }));
  }

  const rightDrawer = (
    <div className="space-y-6">
      <section>
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-color_5">Inventory watch</p>
        <div className="mt-3 flex items-end justify-between"><h3 className="text-sm font-bold">Low stock</h3><span className="text-lg font-bold">{data.metrics.lowStockProducts + data.metrics.outOfStockProducts}</span></div>
        <p className="mt-1 text-[11px] text-color_5">Active products with 5 or fewer units.</p>
        {data.lowStockItems.length ? <div className="mt-3 space-y-3">{data.lowStockItems.slice(0, 5).map((item) => <div key={item.id} className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><ProductThumb name={item.name} image={item.image} size="h-9 w-9" /><div className="min-w-0"><p className="truncate text-xs font-semibold">{item.name}</p><p className="text-[10px] text-color_5">{item.category}</p></div></div><span className="shrink-0 rounded-full bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-600">{item.stock} left</span></div>)}</div> : <p className="mt-3 text-xs text-color_5">No low-stock products.</p>}
      </section>
      <section className="border-t border-color_3 pt-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-color_5">Sales leaders</p>
        <h3 className="mt-2 text-sm font-bold">Top products</h3>
        {data.topProducts.length ? <div className="mt-3 space-y-3">{data.topProducts.slice(0, 4).map((item) => <div key={item.id} className="flex items-center gap-2"><ProductThumb name={item.name} image={item.image} size="h-9 w-9" /><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-semibold">{item.name}</p><span className="shrink-0 text-[10px] text-color_5">{item.units} sold</span></div><p className="mt-1 text-[10px] text-color_5">{money(item.revenue)}</p></div></div>)}</div> : <p className="mt-3 text-xs text-color_5">No delivered sales yet.</p>}
      </section>
    </div>
  );

  const overview = <OverviewView data={data} />;

  const productsView = <ProductsView data={data} activeSubTab={activeSubTab} />;

  const reviewFilter = activeSubTab === "reviews-visible"
    ? "visible"
    : activeSubTab === "reviews-hidden" ? "hidden" : "all";
  const reviewsView = (
    <DashboardLabReviewsManager
      key={activeSubTab}
      initialReviews={data.reviews}
      visibilityFilter={reviewFilter}
    />
  );

  const storeOrdersView = <StoreOrdersView data={data} />;

  const accountLabels: Record<DashboardTab, string> = {
    overview: "Overview", products: "Products", "store-orders": "Orders", reviews: "Reviews", analytics: "Analytics",
    "account-overview": "Overview", "account-orders": "My Orders",
    "account-notifications": "Notifications", "account-settings": "Settings",
    "developer-shell": "Shell", "developer-components": "Components",
    "developer-navigation": "Navigation",
  };
  const accountOrders = data.accountOrders.filter((order) => {
    if (activeSubTab === "orders-active") return ["placed", "processing", "shipped"].includes(order.status);
    if (activeSubTab === "orders-completed") return order.status === "delivered";
    return true;
  });
  const visibleNotifications = accountNotifications.filter((item) =>
    activeSubTab !== "notifications-unread" || !item.read_at
  );
  const savedAddresses = [...new Set(data.accountOrders.map((order) => order.address.trim()).filter(Boolean))];

  async function markAccountNotificationRead(id: string) {
    try {
      await notifications.markRead(id);
      setAccountNotifications((current) => current.map((item) =>
        item.id === id ? { ...item, read_at: new Date().toISOString() } : item
      ));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not mark notification as read.");
    }
  }

  async function removeAccountNotification(id: string) {
    try {
      await notifications.remove(id);
      setAccountNotifications((current) => current.filter((item) => item.id !== id));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not delete notification.");
    }
  }

  const accountView = <AccountView
    data={data}
    activeTab={activeTab}
    activeSubTab={activeSubTab}
    accountLabels={accountLabels}
    accountOrders={accountOrders}
    visibleNotifications={visibleNotifications}
    unreadNotificationCount={unreadNotificationCount}
    savedAddresses={savedAddresses}
    expandedOrderId={expandedOrderId}
    setExpandedOrderId={setExpandedOrderId}
    compactRows={compactRows}
    emailUpdates={emailUpdates}
    setEmailUpdates={setEmailUpdates}
    orderAlerts={orderAlerts}
    setOrderAlerts={setOrderAlerts}
    markAccountNotificationRead={markAccountNotificationRead}
    removeAccountNotification={removeAccountNotification}
  />;

  const developerView = <DeveloperView activeTab={activeTab} activeSubTab={activeSubTab} accountLabels={accountLabels} data={data} navGroups={navGroups} subTabs={subTabs} />;


  const analyticsView = <AnalyticsView data={data} />;

  const playgroundView = <ShellPlaygroundView features={features} enabledCount={enabledCount} toggleFeature={toggleFeature} setAccent={setAccent} showBanner={showBanner} setShowBanner={setShowBanner} showSidebarTop={showSidebarTop} setShowSidebarTop={setShowSidebarTop} showSearch={showSearch} setShowSearch={setShowSearch} />;

  const titleMap: Record<DashboardTab, string> = {
    overview: "Store overview", products: "Products", "store-orders": "Orders", reviews: "Customer reviews", analytics: "Analytics",
    "account-overview": "Overview", "account-orders": "My Orders",
    "account-notifications": "Notifications", "account-settings": "Settings",
    "developer-shell": "Shell", "developer-components": "Components",
    "developer-navigation": "Navigation",
  };

  return (
    <Shell
      brandName="ShopCraft"
      heightMode="parent"
      isSuperAdmin={data.currentUser.role === "super_admin"}
      brandSubtitle="Ecommerce · Dashboard"
      brandIcon={LayoutDashboard}
      title={titleMap[activeTab]}
      eyebrow="Private experimental workspace"
      description="A shared workspace for your store, account, and developer tools."
      navGroups={navGroups.map((group) => group.label !== "My Account" ? group : ({
        ...group,
        items: group.items.map((item) => item.id !== "account-notifications" ? item : ({
          ...item,
          badge: unreadNotificationCount > 0 ? <span className="rounded-full bg-color_6 px-2 py-0.5 text-[10px] font-bold text-white">{unreadNotificationCount}</span> : undefined,
        })),
      }))}
      subTabs={subTabs}
      tabParam="tab"
      subTabParam="subtab"
      brandAccent={accent}
      breadcrumbs={<div className="flex items-center gap-2 text-[11px] text-color_5"><Link href="/ecommerce" className="hover:text-color_4 hover:underline">Store</Link><span>/</span><Link href={route("account-overview", "account-overview-main")} className="hover:text-color_4 hover:underline">My Account</Link><span>/</span><strong className="text-color_4">Dashboard</strong></div>}
      searchSlot={showSearch ? <div className="hidden items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 sm:flex"><Search size={14} /> Search store <kbd className="ml-3 rounded border border-color_3 px-1.5 py-0.5 text-[10px]"><Command size={10} /></kbd></div> : undefined}
      headerActions={<span className="hidden items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-600 sm:flex"><CheckCircle2 size={13} /> Live data · Admin tools</span>}
      sidebarTop={showSidebarTop ? <div className="flex items-center justify-between rounded-lg bg-color_1 px-3 py-2"><span className="text-[10px] font-bold uppercase tracking-wide text-color_5">Store workspace</span><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-600">LIVE</span></div> : undefined}
      sidebarFooter={<div className="flex items-center gap-2 px-1"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-color_3 text-[10px] font-bold">SA</span><div><p className="text-xs font-semibold">Super admin</p><p className="text-[10px] text-color_5">Super admin</p></div></div>}
      bannerSlot={showBanner ? <div className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs"><Bell size={15} className="shrink-0 text-color_6" /><span className="flex-1">This dashboard works with live Ecommerce data. Product and order changes save to your store.</span><button type="button" onClick={() => setShowBanner(false)} className="font-semibold text-color_5 hover:text-color_4">Dismiss</button></div> : undefined}
      rightDrawerSlot={activeTab === "overview" ? rightDrawer : undefined}
      footerSlot={<div className="flex items-center justify-between"><span>Dashboard · Live Ecommerce data</span><span>Live workspace · {new Date(data.generatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></div>}
      features={features}
    >
      {activeTab === "overview" && overview}
      {activeTab === "products" && productsView}
      {activeTab === "store-orders" && storeOrdersView}
      {activeTab === "reviews" && reviewsView}
      {activeTab === "analytics" && analyticsView}
      {activeTab.startsWith("account-") && accountView}
      {activeTab === "developer-shell" && playgroundView}
      {(activeTab === "developer-components" || activeTab === "developer-navigation") && developerView}
    </Shell>
  );
}
