"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity, BarChart3, Bell, Boxes, CalendarDays, CheckCircle2,
  CircleHelp, ClipboardList, Code2, Command, Component, LayoutDashboard,
  MapPin, Package, Search, Settings2, Star, UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DashboardLabShell, type DashboardLabFeatures } from "./DashboardLabShell";
import type { DashboardLabData, DashboardLabOrderStatus } from "./DashboardLabTypes";
import { DashboardLabOrderStatus as EditableOrderStatus } from "@/mini-apps/ecommerce/features/dashboard-lab/components/DashboardLabOrderStatus";
import { DashboardLabProductsManager } from "@/mini-apps/ecommerce/features/dashboard-lab/components/DashboardLabProductsManager";
import { DashboardLabReviewsManager } from "@/mini-apps/ecommerce/features/dashboard-lab/components/DashboardLabReviewsManager";

type DashboardTab =
  | "overview" | "products" | "reviews" | "analytics"
  | "account-profile" | "account-orders" | "account-addresses" | "account-settings"
  | "developer-shell" | "developer-components" | "developer-navigation";

type LabSubTab = { id: string; label: string; value: string; href: string };

const route = (tab: DashboardTab, subtab: string) =>
  "/ecommerce/admin/lab?tab=" + tab + "&subtab=" + subtab;

const navGroups = [
  {
    label: "Store",
    items: [
      { id: "overview", label: "Overview", href: route("overview", "overview-main"), icon: LayoutDashboard },
      { id: "products", label: "Products", href: route("products", "products-list"), icon: Package },
      { id: "reviews", label: "Reviews", href: route("reviews", "reviews-all"), icon: Star },
      { id: "analytics", label: "Analytics", href: route("analytics", "analytics-main"), icon: BarChart3 },
    ],
  },
  {
    label: "My Account",
    items: [
      { id: "account-profile", label: "Profile", href: route("account-profile", "profile-main"), icon: UserRound },
      { id: "account-orders", label: "My Orders", href: route("account-orders", "orders-main"), icon: ClipboardList },
      { id: "account-addresses", label: "Addresses", href: route("account-addresses", "addresses-main"), icon: MapPin },
      { id: "account-settings", label: "Settings", href: route("account-settings", "settings-main"), icon: Settings2 },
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
    case "products": return [
      make("products-list", "Products", "products-list"),
      make("products-add", "Add Product", "products-add"),
    ];
    case "reviews": return [
      make("reviews-all", "All Reviews", "reviews-all"),
      make("reviews-visible", "Visible", "reviews-visible"),
      make("reviews-hidden", "Hidden", "reviews-hidden"),
    ];
    case "analytics": return [make("analytics-main", "Analytics", "analytics-main")];
    case "account-profile": return [make("profile-main", "Profile", "profile-main")];
    case "account-orders": return [make("orders-main", "My Orders", "orders-main")];
    case "account-addresses": return [make("addresses-main", "Addresses", "addresses-main")];
    case "account-settings": return [make("settings-main", "Settings", "settings-main")];
    case "developer-shell": return [make("shell-main", "Shell Playground", "shell-main")];
    case "developer-components": return [make("components-main", "Components", "components-main")];
    case "developer-navigation": return [make("navigation-main", "Navigation", "navigation-main")];
  }
}

const testCases: Array<{ key: keyof DashboardLabFeatures; label: string }> = [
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
    <article className="rounded-2xl border border-color_3 bg-color_2 p-5">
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

function ProductThumb({ name, image, size = "h-10 w-10" }: { name: string; image?: string; size?: string }) {
  return <div className={size + " shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_3"}>
    {image ? <img src={image} alt={name} className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-xs font-bold text-color_5">{name.slice(0, 1).toUpperCase()}</span>}
  </div>;
}

function DataTable({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto rounded-xl border border-color_3"><table className="w-full min-w-[620px] text-left text-xs">{children}</table></div>;
}

export function DashboardLabPlayground({ data }: { data: DashboardLabData }) {
  const searchParams = useSearchParams();
  const validTabs: DashboardTab[] = [
    "overview", "products", "reviews", "analytics",
    "account-profile", "account-orders", "account-addresses", "account-settings",
    "developer-shell", "developer-components", "developer-navigation",
  ];
  const requestedTab = searchParams.get("tab") as DashboardTab | null;
  const activeTab: DashboardTab = requestedTab && validTabs.includes(requestedTab) ? requestedTab : "overview";
  const subTabs = getSubTabs(activeTab);
  const requestedSubTab = searchParams.get("subtab");
  const activeSubTab = subTabs.some((tab) => tab.value === requestedSubTab)
    ? requestedSubTab!
    : subTabs[0]?.value;
  const [features, setFeatures] = useState<DashboardLabFeatures>({
    sidebar: true, navigation: true, header: true, subTabs: true, rightDrawer: true,
    footer: true, mobileDrawer: true, collapsibleSidebar: false, search: true,
    headerActions: true, sidebarTop: true, sidebarFooter: true, banner: true,
  });
  const [accent, setAccent] = useState("var(--color-color_6)");
  const [showBanner, setShowBanner] = useState(true);
  const [showSidebarTop, setShowSidebarTop] = useState(true);
  const [showSearch, setShowSearch] = useState(true);
  const enabledCount = useMemo(() => Object.values(features).filter(Boolean).length, [features]);

  function toggleFeature(key: keyof DashboardLabFeatures) {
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

  const overview = (
    <div className="space-y-7">
      <section className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">Store performance</p><h2 className="mt-1 text-xl font-bold">Your store at a glance</h2><p className="mt-1 text-sm text-color_5">These numbers come from your Ecommerce database.</p></div>
        <div className="flex items-center gap-2 rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-xs text-color_5"><CalendarDays size={14} /> Updated {dateLabel(data.generatedAt)}</div>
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
      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
          <div><h3 className="text-sm font-bold">Delivered sales · last 7 days</h3><p className="mt-1 text-xs text-color_5">Revenue grouped by order date.</p></div>
          <div className="mt-6 flex h-44 items-end gap-3">
            {data.dailySales.map((day) => {
              const max = Math.max(1, ...data.dailySales.map((item) => item.revenue));
              const height = day.revenue ? Math.max(5, day.revenue / max * 100) : 2;
              return <div key={day.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex w-full flex-1 items-end"><div className="w-full rounded-t-md" style={{ height: height + "%", backgroundColor: "var(--dashboard-lab-accent)" }} title={money(day.revenue)} /></div><span className="text-[10px] text-color_5">{day.label}</span></div>;
            })}
          </div>
        </div>
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
          <h3 className="text-sm font-bold">Order status</h3><p className="mt-1 text-xs text-color_5">All orders in your store.</p>
          <div className="mt-4 space-y-3">{(["placed", "processing", "shipped", "delivered", "cancelled"] as DashboardLabOrderStatus[]).map((status) => {
            const count = data.orderStatusCounts[status] || 0;
            const width = data.metrics.totalOrders ? count / data.metrics.totalOrders * 100 : 0;
            return <div key={status}><div className="flex justify-between text-xs"><span className="capitalize text-color_5">{status}</span><strong>{count}</strong></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-color_3"><div className="h-full rounded-full" style={{ width: width + "%", backgroundColor: "var(--dashboard-lab-accent)" }} /></div></div>;
          })}</div>
        </div>
      </section>
      <section className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-bold">Recent orders</h3><p className="mt-1 text-xs text-color_5">Latest orders from your store.</p></div><span className="text-xs text-color_5">{data.recentOrders.length} shown</span></div>
        {data.recentOrders.length ? <DataTable><thead className="bg-color_1 text-[10px] uppercase tracking-wide text-color_5"><tr><th className="px-3 py-3">Order</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Items</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Date</th></tr></thead><tbody>{data.recentOrders.slice(0, 6).map((order) => <tr key={order.id} className="border-t border-color_3"><td className="px-3 py-3 font-semibold">#{order.id.slice(0, 8)}</td><td className="px-3 py-3">{order.customerName}</td><td className="px-3 py-3">{order.itemCount}</td><td className="px-3 py-3 font-semibold">{money(order.total)}</td><td className="px-3 py-3"><EditableOrderStatus id={order.id} initialStatus={order.status} /></td><td className="px-3 py-3 text-color_5">{relativeLabel(order.createdAt)}</td></tr>)}</tbody></DataTable> : <EmptyState label="No orders found in the store yet." />}
      </section>
    </div>
  );

  const ordersView = (
    <section className="space-y-4">
      <div><h2 className="text-lg font-bold">Orders</h2><p className="mt-1 text-sm text-color_5">Update order status right from its status pill.</p></div>
      {data.recentOrders.length ? <DataTable><thead className="bg-color_2 text-[10px] uppercase tracking-wide text-color_5"><tr><th className="px-3 py-3">Order ID</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Items</th><th className="px-3 py-3">Total</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Created</th></tr></thead><tbody>{data.recentOrders.map((order) => <tr key={order.id} className="border-t border-color_3"><td className="px-3 py-3 font-semibold">#{order.id}</td><td className="px-3 py-3">{order.customerName}</td><td className="px-3 py-3">{order.itemCount}</td><td className="px-3 py-3 font-semibold">{money(order.total)}</td><td className="px-3 py-3"><EditableOrderStatus id={order.id} initialStatus={order.status} /></td><td className="px-3 py-3 text-color_5">{dateLabel(order.createdAt)}</td></tr>)}</tbody></DataTable> : <EmptyState label="No orders found." />}
    </section>
  );

  const productsView = (
    <DashboardLabProductsManager
      key={activeSubTab}
      initialProducts={data.products}
      initialMode={activeSubTab === "products-add" ? "add" : "list"}
    />
  );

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

  const accountLabels: Record<DashboardTab, string> = {
    overview: "Overview", products: "Products", reviews: "Reviews", analytics: "Analytics",
    "account-profile": "Profile", "account-orders": "My Orders",
    "account-addresses": "Addresses", "account-settings": "Settings",
    "developer-shell": "Shell", "developer-components": "Components",
    "developer-navigation": "Navigation",
  };
  const accountView = (
    <section className="max-w-3xl space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">My Account</p>
        <h2 className="mt-1 text-lg font-bold">{accountLabels[activeTab]}</h2>
        <p className="mt-1 text-sm text-color_5">This section is now in the right place. We can build its features and redesign its components later.</p>
      </div>
      <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <h3 className="text-sm font-bold">{accountLabels[activeTab]}</h3>
        <p className="mt-2 text-sm leading-6 text-color_5">Navigation is ready. The working profile, order, address, and settings components will come in a later step.</p>
      </div>
    </section>
  );

  const developerPlaceholder = (
    <section className="max-w-3xl space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">Developer</p>
        <h2 className="mt-1 text-lg font-bold">{accountLabels[activeTab]}</h2>
        <p className="mt-1 text-sm text-color_5">The navigation is ready. We can add and redesign the shared components later.</p>
      </div>
      <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <p className="text-sm leading-6 text-color_5">This workspace is a placeholder for now. No existing shell behavior has been removed.</p>
      </div>
    </section>
  );

  const analyticsView = (
    <section className="space-y-5">
      <div><h2 className="text-lg font-bold">Store analytics</h2><p className="mt-1 text-sm text-color_5">Sales are counted from delivered orders only, matching the existing Ecommerce analytics.</p></div>
      <div className="grid gap-3 sm:grid-cols-3"><MetricCard label="Delivered revenue" value={money(data.metrics.deliveredRevenue)} note="Completed sales" icon={BarChart3} /><MetricCard label="Average order value" value={money(data.metrics.averageOrderValue)} note="Delivered orders" icon={ShoppingBag} /><MetricCard label="Units sold" value={String(data.topProducts.reduce((sum, item) => sum + item.units, 0))} note="Across top products shown" icon={Boxes} /></div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Best-selling products</h3>{data.topProducts.length ? <div className="mt-4 space-y-4">{data.topProducts.map((item) => <div key={item.id} className="flex items-center gap-3"><ProductThumb name={item.name} image={item.image} size="h-11 w-11" /><div className="min-w-0 flex-1"><div className="flex justify-between gap-3 text-xs"><span className="truncate font-semibold">{item.name}</span><span className="shrink-0 text-color_5">{item.units} units</span></div><p className="mt-1 text-[11px] text-color_5">{money(item.revenue)} · {item.category}</p></div></div>)}</div> : <p className="mt-4 text-xs text-color_5">No delivered product sales yet.</p>}</div>
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Revenue by category</h3>{data.categorySales.length ? <div className="mt-4 space-y-4">{data.categorySales.map((item) => <div key={item.name}><div className="flex justify-between gap-3 text-xs"><span className="font-semibold">{item.name}</span><span className="text-color_5">{money(item.revenue)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-color_3"><div className="h-full rounded-full" style={{ width: (item.revenue / Math.max(1, data.categorySales[0].revenue) * 100) + "%", backgroundColor: "var(--dashboard-lab-accent)" }} /></div></div>)}</div> : <p className="mt-4 text-xs text-color_5">No category sales yet.</p>}</div>
      </div>
    </section>
  );

  const playgroundView = (
    <section className="space-y-5">
      <div><h2 className="text-lg font-bold">Shell props playground</h2><p className="mt-1 text-sm text-color_5">Switch shared shell features on and off. The store data stays loaded.</p></div>
      <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-bold">Optional features</h3><p className="mt-1 text-xs text-color_5">Test each region without changing the dashboard code.</p></div><span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-bold">{enabledCount} enabled</span></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{testCases.map((item) => <button key={item.key} type="button" aria-pressed={!!features[item.key]} onClick={() => toggleFeature(item.key)} className={"flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition " + (features[item.key] ? "border-color_6 bg-color_1" : "border-color_3 bg-color_1/40 text-color_5")}>{item.label}<span className={"h-2 w-2 rounded-full " + (features[item.key] ? "bg-emerald-500" : "bg-color_3")} /></button>)}</div>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-color_3 pt-4"><span className="text-xs font-semibold">Brand accent</span>{["var(--color-color_6)", "#2563eb", "#0f766e", "#c2410c", "#7c3aed"].map((color) => <button key={color} type="button" aria-label={"Set accent " + color} onClick={() => setAccent(color)} className="h-7 w-7 rounded-full border-2 border-color_3" style={{ backgroundColor: color }} />)}<button type="button" onClick={() => setShowBanner((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showBanner ? "Hide" : "Show"} banner slot</button><button type="button" onClick={() => setShowSidebarTop((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSidebarTop ? "Hide" : "Show"} sidebar top</button><button type="button" onClick={() => setShowSearch((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSearch ? "Hide" : "Show"} search</button></div>
      </div>
      <div className="rounded-xl border border-dashed border-color_3 p-5"><div className="flex items-start gap-3"><CircleHelp size={17} className="mt-0.5 shrink-0 text-color_5" /><div><h3 className="text-sm font-bold">Data source</h3><p className="mt-1 text-xs leading-5 text-color_5">The dashboard reads Ecommerce products, orders, and reviews. Product edits and order status changes save to the live collections. Shell feature switches only change this browser view.</p></div></div></div>
    </section>
  );

  const titleMap: Record<DashboardTab, string> = {
    overview: "Store overview", products: "Products", reviews: "Customer reviews", analytics: "Analytics",
    "account-profile": "Profile", "account-orders": "My Orders",
    "account-addresses": "Addresses", "account-settings": "Settings",
    "developer-shell": "Shell", "developer-components": "Components",
    "developer-navigation": "Navigation",
  };

  return (
    <DashboardLabShell
      brandName="ShopCraft"
      brandSubtitle="Ecommerce · Dashboard Lab"
      brandIcon={LayoutDashboard}
      title={titleMap[activeTab]}
      eyebrow="Private experimental workspace"
      description="A shared workspace for your store, account, and developer tools."
      navGroups={navGroups}
      subTabs={subTabs}
      tabParam="tab"
      subTabParam="subtab"
      brandAccent={accent}
      breadcrumbs={<div className="flex items-center gap-2 text-[11px] text-color_5"><Link href="/ecommerce" className="hover:text-color_4 hover:underline">Store</Link><span>/</span><Link href={tabs[5].href} className="hover:text-color_4 hover:underline">My Account</Link><span>/</span><strong className="text-color_4">Dashboard Lab</strong></div>}
      searchSlot={showSearch ? <div className="hidden items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 sm:flex"><Search size={14} /> Search store <kbd className="ml-3 rounded border border-color_3 px-1.5 py-0.5 text-[10px]"><Command size={10} /></kbd></div> : undefined}
      headerActions={<span className="hidden items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-600 sm:flex"><CheckCircle2 size={13} /> Live data · Admin tools</span>}
      sidebarTop={showSidebarTop ? <div className="flex items-center justify-between rounded-lg bg-color_1 px-3 py-2"><span className="text-[10px] font-bold uppercase tracking-wide text-color_5">Store workspace</span><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-600">LIVE</span></div> : undefined}
      sidebarFooter={<div className="flex items-center gap-2 px-1"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-color_3 text-[10px] font-bold">SA</span><div><p className="text-xs font-semibold">Super admin</p><p className="text-[10px] text-color_5">Super admin</p></div></div>}
      bannerSlot={showBanner ? <div className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs"><Bell size={15} className="shrink-0 text-color_6" /><span className="flex-1">This lab works with live Ecommerce data. Product and order changes save to your store.</span><button type="button" onClick={() => setShowBanner(false)} className="font-semibold text-color_5 hover:text-color_4">Dismiss</button></div> : undefined}
      rightDrawerSlot={rightDrawer}
      footerSlot={<div className="flex items-center justify-between"><span>Dashboard Lab · Live Ecommerce data</span><span>Live workspace · {new Date(data.generatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></div>}
      features={features}
    >
      {activeTab === "overview" && overview}
      {activeTab === "products" && productsView}
      {activeTab === "reviews" && reviewsView}
      {activeTab === "analytics" && analyticsView}
      {activeTab.startsWith("account-") && accountView}
      {activeTab === "developer-shell" && playgroundView}
      {(activeTab === "developer-components" || activeTab === "developer-navigation") && developerPlaceholder}
    </DashboardLabShell>
  );
}
