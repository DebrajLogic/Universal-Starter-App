"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BarChart3, Bell, Boxes, CheckCircle2, ClipboardList, Code2, Command, LayoutDashboard,
  Package, Search, Settings2, ShoppingBag, Star, Component,
} from "lucide-react";
import { Shell, type DashboardFeatures } from "@/MainApp/shared/components/dashboard/Shell";
import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import type { DashboardTab, LabSubTab } from "./types";
import { money, ProductThumb } from "./store/parts";
import { Overview } from "./store/Overview";
import { OrdersContent } from "./store/OrdersContent";
import { Analytics as AnalyticsContent } from "./store/AnalyticsContent";
import { Products } from "./store/ProductsContent";
import { Reviews } from "./store/ReviewContent";
import { Account } from "./my-account/Account";
import { Developer } from "./developer/Developer";
import { ShellPlayground } from "./developer/Shell";
import { notifications } from "@/shared/notifications";
import { notify } from "@/shared/plugins/toast/ToastPlugin";
import { saveNotificationPreferences } from "@/shared/notifications/notification-preferences.actions";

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

export type DashboardClientProps = { data: DashboardLabData };

export function DashboardClient({ data }: DashboardClientProps) {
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
  const [emailUpdates, setEmailUpdates] = useState(data.notificationPreferences.emailUpdates);
  const [orderAlerts, setOrderAlerts] = useState(data.notificationPreferences.orderAlerts);
  const [compactRows, setCompactRows] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [accountNotifications, setAccountNotifications] = useState(data.accountNotifications);
  const unreadNotificationCount = accountNotifications.filter((item) => !item.read_at).length;
  const enabledCount = useMemo(() => Object.values(features).filter(Boolean).length, [features]);

  useEffect(() => {
    const refreshNotifications = async () => {
      try {
        const latest = await notifications.getForUser(data.currentUser.id);
        setAccountNotifications(latest);
      } catch {
        // Keep the current list visible if a refresh fails.
      }
    };
    window.addEventListener("usa-notifications-change", refreshNotifications);
    return () => window.removeEventListener("usa-notifications-change", refreshNotifications);
  }, [data.currentUser.id]);

  async function savePreferences(next: { emailUpdates: boolean; orderAlerts: boolean }) {
    try {
      const saved = await saveNotificationPreferences(next);
      setEmailUpdates(saved.emailUpdates);
      setOrderAlerts(saved.orderAlerts);
      notify.success("Notification preferences saved.");
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not save notification preferences.");
    }
  }

  const updateEmailUpdates = (value: boolean) => {
    void savePreferences({ emailUpdates: value, orderAlerts });
  };
  const updateOrderAlerts = (value: boolean) => {
    void savePreferences({ emailUpdates, orderAlerts: value });
  };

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

  const overview = <Overview data={data} />;

  const productsView = <Products data={data} activeSubTab={activeSubTab} />;

  const reviewsView = <Reviews data={data} activeSubTab={activeSubTab} />;

  const storeOrdersView = <OrdersContent data={data} />;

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

  const accountView = <Account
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
    setCompactRows={setCompactRows}
    emailUpdates={emailUpdates}
    setEmailUpdates={updateEmailUpdates}
    orderAlerts={orderAlerts}
    setOrderAlerts={updateOrderAlerts}
    markAccountNotificationRead={markAccountNotificationRead}
    removeAccountNotification={removeAccountNotification}
  />;

  const developerView = <Developer activeTab={activeTab} activeSubTab={activeSubTab} accountLabels={accountLabels} data={data} navGroups={navGroups} subTabs={subTabs} />;


  const analyticsView = <AnalyticsContent data={data} />;

  const playgroundView = <ShellPlayground features={features} enabledCount={enabledCount} toggleFeature={toggleFeature} setAccent={setAccent} showBanner={showBanner} setShowBanner={setShowBanner} showSidebarTop={showSidebarTop} setShowSidebarTop={setShowSidebarTop} showSearch={showSearch} setShowSearch={setShowSearch} />;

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
