"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bell, LayoutDashboard, Settings, ShoppingBag, UserRound } from "lucide-react";
import { AuthSignOutButton, notify, notifications } from "@/MainApp";
import type { AuthUser, AppNotification } from "@/MainApp";
import type { OrderRecord } from "../../orders/orders.types";
import type { Review } from "../../../shared/types";
import { CustomerOrdersClient } from "../../orders/components/CustomerOrdersClient";
import { Shell as DashboardShell } from "@/MainApp/shared/components/dashboard";
import { MyAccount, type MyAccountSection } from "@/mini-apps/ecommerce/features/my-account/MyAccount";
import { Profile } from "@/mini-apps/ecommerce/features/my-account/components/Profile";
import { getNotificationPreferences, saveNotificationPreferences } from "@/shared/notifications/notification-preferences.actions";

type Tab = MyAccountSection;

const tabValues: Tab[] = ["overview", "orders", "notifications", "settings"];

function defaultSubTab(tab: Tab) {
  if (tab === "orders") return "orders-all";
  if (tab === "notifications") return "notifications-all";
  if (tab === "settings") return "settings-general";
  return "overview-main";
}

export function CustomerAccountClient({ user, orders, reviews, initialNotifications, tab }: {
  user: AuthUser;
  orders: OrderRecord[];
  reviews: Review[];
  initialNotifications: AppNotification[];
  tab: Tab;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("section") as Tab | null;
  const activeTab = requestedTab && tabValues.includes(requestedTab) ? requestedTab : tab;
  const requestedSubTab = searchParams.get("subtab");
  const subTabs = activeTab === "orders"
    ? [
        { id: "orders-all", label: "All", value: "orders-all", href: "?section=orders&subtab=orders-all" },
        { id: "orders-completed", label: "Completed", value: "orders-completed", href: "?section=orders&subtab=orders-completed" },
        { id: "orders-in-progress", label: "In Process", value: "orders-in-progress", href: "?section=orders&subtab=orders-in-progress" },
        { id: "orders-cancelled", label: "Cancelled", value: "orders-cancelled", href: "?section=orders&subtab=orders-cancelled" },
      ]
    : activeTab === "notifications"
      ? [
          { id: "notifications-all", label: "All", value: "notifications-all", href: "?section=notifications&subtab=notifications-all" },
          { id: "notifications-unread", label: "Unread", value: "notifications-unread", href: "?section=notifications&subtab=notifications-unread" },
        ]
      : activeTab === "settings"
        ? [
            { id: "settings-general", label: "General", value: "settings-general", href: "?section=settings&subtab=settings-general" },
            { id: "settings-appearance", label: "Appearance", value: "settings-appearance", href: "?section=settings&subtab=settings-appearance" },
            { id: "settings-security", label: "Security", value: "settings-security", href: "?section=settings&subtab=settings-security" },
            { id: "settings-notifications", label: "Notifications", value: "settings-notifications", href: "?section=settings&subtab=settings-notifications" },
          ]
        : [];
  const activeSubTab = subTabs.some(item => item.value === requestedSubTab)
    ? requestedSubTab!
    : defaultSubTab(activeTab);
  const [items, setItems] = useState(initialNotifications);
  const [compactRows, setCompactRows] = useState(false);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const unreadCount = items.filter(item => !item.read_at).length;
  const savedAddresses = [...new Set(orders.map(order => order.address.trim()).filter(Boolean))];
  const activeOrders = orders.filter(order => ["placed", "processing", "shipped"].includes(order.status)).length;
  const filteredOrders = orders.filter(order => {
    if (activeSubTab === "orders-completed") return order.status === "delivered";
    if (activeSubTab === "orders-in-progress") return ["placed", "processing", "shipped"].includes(order.status);
    if (activeSubTab === "orders-cancelled") return order.status === "cancelled";
    return true;
  });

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

  const page = {
    overview: { title: "Overview", description: "Your account details and activity, all in one place." },
    orders: { title: "My Orders", description: "Your order history and delivery details." },
    notifications: { title: "Notifications", description: "Your account notifications and updates." },
    settings: { title: "Settings", description: "Manage your account preferences and security." },
  }[activeTab];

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
      onNavigate={id => {
        const nextTab = id as Tab;
        router.push("?section=" + nextTab + "&subtab=" + defaultSubTab(nextTab));
      }}
      subTabs={subTabs}
      tabParam="section"
      subTabParam="subtab"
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
      <MyAccount
        user={{ name: user.name || "Customer", email: user.email || "", role: user.role || "customer" }}
        section={activeTab}
        activeSubTab={activeSubTab}
        orderCount={orders.length}
        inProgressOrderCount={activeOrders}
        savedAddressCount={savedAddresses.length}
        unreadNotificationCount={unreadCount}
        ordersContent={<CustomerOrdersClient orders={filteredOrders} initialReviews={reviews} userId={user.id} customerName={user.name || user.email || "Customer"} compactRows={compactRows} />}
        notifications={items}
        compactRows={compactRows}
        onCompactRowsChange={setCompactRows}
        emailUpdates={emailUpdates}
        orderAlerts={orderAlerts}
        onEmailUpdatesChange={value => void updateNotificationPreferences({ emailUpdates: value, orderAlerts })}
        onOrderAlertsChange={value => void updateNotificationPreferences({ emailUpdates, orderAlerts: value })}
        onMarkNotificationRead={id => void markRead(id)}
        onDeleteNotification={id => void remove(id)}
      />
    </DashboardShell>
  );
}
