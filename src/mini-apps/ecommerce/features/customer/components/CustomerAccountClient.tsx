"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, LayoutDashboard, Settings, ShoppingBag, UserRound } from "lucide-react";
import { AuthSignOutButton, notify, notifications } from "@/MainApp";
import type { AuthUser, AppNotification } from "@/MainApp";
import type { OrderRecord } from "../../orders/orders.types";
import type { Review } from "../../../shared/types";
import { CustomerOrderMetrics } from "./CustomerOrderMetrics";
import { CustomerNotificationList } from "./CustomerNotificationList";
import { RecentOrderRow } from "../../orders/components/RecentOrderRow";
import { CustomerOrdersClient } from "../../orders/components/CustomerOrdersClient";
import { EmptyState } from "../../../shared/components/EmptyState";
import { Shell as DashboardShell } from "@/MainApp/shared/components/dashboard";
import { Profile, Security, Appearance } from "@/mini-apps/ecommerce/features/my-account";
import { getNotificationPreferences, saveNotificationPreferences } from "@/shared/notifications/notification-preferences.actions";

type Tab = "overview" | "orders" | "notifications" | "settings";
type SettingsTab = "general" | "appearance" | "security" | "notifications";

export function CustomerAccountClient({ user, orders, reviews, initialNotifications, tab }: {
  user: AuthUser;
  orders: OrderRecord[];
  reviews: Review[];
  initialNotifications: AppNotification[];
  tab: Tab;
}) {
  const [items, setItems] = useState(initialNotifications);
  const [activeTab, setActiveTab] = useState<Tab>(tab);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("general");
  const [compactRows, setCompactRows] = useState(false);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const unreadCount = items.filter(item => !item.read_at).length;
  const savedAddresses = [...new Set(orders.map(order => order.address.trim()).filter(Boolean))];
  const activeOrders = orders.filter(order => ["placed", "processing", "shipped"].includes(order.status)).length;

  useEffect(() => {
    let mounted = true;
    getNotificationPreferences().then(value => {
      if (!mounted) return;
      setEmailUpdates(value.emailUpdates);
      setOrderAlerts(value.orderAlerts);
    }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  async function updateNotificationPreferences(next: { emailUpdates: boolean; orderAlerts: boolean }) {
    try {
      const saved = await saveNotificationPreferences(next);
      setEmailUpdates(saved.emailUpdates);
      setOrderAlerts(saved.orderAlerts);
      notify.success("Notification preferences saved.");
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not save notification preferences.");
    }
  }

  async function markRead(id: string) {
    try {
      await notifications.markRead(id);
      setItems(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not mark notification as read.");
    }
  }

  async function remove(id: string) {
    try {
      await notifications.remove(id);
      setItems(current => current.filter(item => item.id !== id));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not delete notification.");
    }
  }

  const firstName = user.name?.split(" ")[0] || "there";
  const page = {
    overview: { title: `Hello, ${firstName}.`, description: "Your orders and account details, all in one place." },
    orders: { title: "Your orders", description: "Track purchases, review past orders, and manage your account." },
    notifications: { title: "Notifications", description: "Order updates and account messages." },
    settings: { title: "Settings", description: "Manage your account preferences and security." },
  }[activeTab];

  const settingsTabs: { id: SettingsTab; label: string }[] = [
    { id: "general", label: "General" },
    { id: "appearance", label: "Appearance" },
    { id: "security", label: "Security" },
    { id: "notifications", label: "Notifications" },
  ];

  return (
    <DashboardShell
      brandName="ShopCraft"
      brandSubtitle="Your account"
      brandIcon={UserRound}
      eyebrow="Your space"
      title={page.title}
      description={page.description}
      roleLabel="Customer account"
      wrapperClassName=""
      heightMode="parent"
      navGroups={[{
        label: "My Account",
        items: [
          { id: "overview", label: "Overview", icon: LayoutDashboard },
          { id: "orders", label: "My Orders", icon: ShoppingBag },
          {
            id: "notifications",
            label: "Notifications",
            icon: Bell,
            badge: unreadCount > 0 ? <span className="rounded-full bg-color_6 px-2 py-0.5 text-[10px] text-white">{unreadCount}</span> : undefined,
          },
          { id: "settings", label: "Settings", icon: Settings },
        ],
      }]}
      activeItemId={activeTab}
      onNavigate={(id) => setActiveTab(id as Tab)}
      sidebarTop={<Profile name={user.name || "Customer"} email={user.email || ""} />}
      sidebarFooter={
        <AuthSignOutButton
          onError={message => notify.error(message)}
          redirectTo="/login?next=%2Fecommerce"
          className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
        />
      }
      footerSlot={<div className="flex items-center justify-between"><span>ShopCraft · My Account</span><span>Orders and account settings</span></div>}
    >
      <section data-component-id="SA-MY-ACCOUNT" className="space-y-5 rounded-2xl bg-color_2 p-5 sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">My Account</p>
          <h2 className="mt-1 text-lg font-bold">{page.title}</h2>
          <p className="mt-1 text-sm text-color_5">Your account details and store activity, all in one place.</p>
        </div>

        {activeTab === "overview" && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(240px,0.8fr)]">
            <article data-component-id="SA-ACCOUNT-PROFILE-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
              <Profile variant="card" name={user.name || "Customer"} email={user.email || ""} role="Customer" />
              <div className="grid gap-4 pt-5 sm:grid-cols-2">
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Full name</p><p className="mt-1 text-sm font-semibold">{user.name || "Customer"}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Email address</p><p className="mt-1 break-all text-sm font-semibold">{user.email || "—"}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Account role</p><p className="mt-1 text-sm font-semibold">Customer</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Orders placed</p><p className="mt-1 text-sm font-semibold">{orders.length}</p></div>
              </div>
            </article>
            <article data-component-id="SA-ACCOUNT-SNAPSHOT-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5">
              <h3 className="text-sm font-bold">Account snapshot</h3>
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between"><span className="text-xs text-color_5">Total orders</span><strong className="text-lg">{orders.length}</strong></div>
                <div className="flex items-center justify-between"><span className="text-xs text-color_5">In progress</span><strong className="text-lg">{activeOrders}</strong></div>
                <div className="flex items-center justify-between"><span className="text-xs text-color_5">Saved addresses</span><strong className="text-lg">{savedAddresses.length}</strong></div>
                <div className="flex items-center justify-between"><span className="text-xs text-color_5">Unread notifications</span><strong className="text-lg">{unreadCount}</strong></div>
              </div>
            </article>
          </div>
        )}

        {activeTab === "overview" && (
          <div className="space-y-4">
            <CustomerOrderMetrics orders={orders} />
            <div>
              <h2 className="font-semibold">Recent orders</h2>
              {orders.length ? <div className="mt-2">{orders.slice(0, 5).map(order => <RecentOrderRow key={order.id} order={order} dateLabel={order.created_at ? new Date(order.created_at).toLocaleDateString() : "Date unavailable"} />)}</div> : (
                <EmptyState title="Your first order will show up here" description="Explore the store and find something you like." action={<Link href="/ecommerce" className="underline">Browse products</Link>} />
              )}
              <button type="button" onClick={() => setActiveTab("orders")} className="mt-4 text-sm underline">View all orders</button>
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <div data-component-id="SA-MY-ORDERS-LIST" className="space-y-3">
            <CustomerOrdersClient orders={orders} initialReviews={reviews} userId={user.id} customerName={user.name || user.email || "Customer"} />
          </div>
        )}

        {activeTab === "notifications" && (
          <div data-component-id="SA-NOTIFICATIONS-LIST" className="rounded-2xl border border-color_3 bg-color_2 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3"><div><h3 className="text-sm font-bold">Your notifications</h3><p className="mt-1 text-xs text-color_5">{unreadCount} unread messages</p></div><span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-semibold">{items.length} shown</span></div>
            <CustomerNotificationList notifications={items} onMarkRead={id => void markRead(id)} onDelete={id => void remove(id)} renderLink={href => <Link href={href} className="mt-2 inline-block text-xs font-semibold text-color_6 underline">Open</Link>} />
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 border-b border-color_3 pb-3">
              {settingsTabs.map(item => <button key={item.id} type="button" onClick={() => setSettingsTab(item.id)} className={"rounded-full px-3 py-2 text-xs font-semibold transition " + (settingsTab === item.id ? "bg-color_6 text-white" : "bg-color_1 text-color_5 hover:text-color_4")}>{item.label}</button>)}
            </div>
            {settingsTab === "general" && (
              <div data-component-id="SA-GENERAL-PREFERENCES" className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5">
                <h3 className="text-sm font-bold">General preferences</h3><p className="mt-1 text-xs text-color_5">Choose how information appears in your dashboard.</p>
                <label className="mt-4 flex items-center justify-between gap-4 border-t border-color_3 py-4"><span><strong className="block text-sm">Compact data rows</strong><span className="mt-1 block text-xs text-color_5">Use tighter spacing in list views.</span></span><input type="checkbox" checked={compactRows} onChange={event => setCompactRows(event.target.checked)} className="h-4 w-4 accent-[var(--color-color_6)]"/></label>
              </div>
            )}
            {settingsTab === "appearance" && <div data-component-id="SA-APPEARANCE-SETTINGS"><Appearance /></div>}
            {settingsTab === "security" && <div data-component-id="SA-ACCOUNT-SECURITY"><Security redirectTo="/ecommerce" onNotice={(type, message) => type === "success" ? notify.success(message) : notify.error(message)} /></div>}
            {settingsTab === "notifications" && (
              <div data-component-id="SA-NOTIFICATION-PREFERENCES" className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5">
                <h3 className="text-sm font-bold">Notification preferences</h3><p className="mt-1 text-xs text-color_5">Choose which store alerts appear in this account. Changes save as soon as you switch an option.</p>
                <div className="mt-4 divide-y divide-color_3">
                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-4 transition hover:bg-color_1"><span><strong className="block text-sm">Store updates</strong><span className="mt-1 block text-xs text-color_5">News and product updates.</span></span><input type="checkbox" checked={emailUpdates} onChange={event => void updateNotificationPreferences({ emailUpdates: event.target.checked, orderAlerts })} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-color_3 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-color_6 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-color_6/40"/></label>
                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-4 transition hover:bg-color_1"><span><strong className="block text-sm">Order alerts</strong><span className="mt-1 block text-xs text-color_5">A notification when an order status changes.</span></span><input type="checkbox" checked={orderAlerts} onChange={event => void updateNotificationPreferences({ emailUpdates, orderAlerts: event.target.checked })} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-color_3 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-color_6 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-color_6/40"/></label>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
