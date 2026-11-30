"use client";

import { useEffect, useState } from "react";
import { Bell, LayoutDashboard, Settings, ShoppingBag, UserRound } from "lucide-react";
import { AuthSignOutButton, notify, notifications } from "@/MainApp";
import type { AuthUser, AppNotification } from "@/MainApp";
import type { OrderRecord } from "../../orders/orders.types";
import type { Review } from "../../../shared/types";
import { CustomerOrdersClient } from "../../orders/components/CustomerOrdersClient";
import { Shell as DashboardShell } from "@/MainApp/shared/components/dashboard";
import { MyAccount, type MyAccountSettingsSection } from "@/mini-apps/ecommerce/features/my-account/MyAccount";
import { getNotificationPreferences, saveNotificationPreferences } from "@/shared/notifications/notification-preferences.actions";

type Tab = "overview" | "orders" | "notifications" | "settings";

export function CustomerAccountClient({ user, orders, reviews, initialNotifications, tab }: {
  user: AuthUser;
  orders: OrderRecord[];
  reviews: Review[];
  initialNotifications: AppNotification[];
  tab: Tab;
}) {
  const [items, setItems] = useState(initialNotifications);
  const [activeTab, setActiveTab] = useState<Tab>(tab);
  const [settingsTab, setSettingsTab] = useState<MyAccountSettingsSection>("general");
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
      onNavigate={id => setActiveTab(id as Tab)}
      sidebarTop={<div className="pb-2"><p className="text-xs font-semibold">{user.name || "Customer"}</p><p className="truncate text-[10px] text-color_5">{user.email || ""}</p></div>}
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
        settingsSection={settingsTab}
        showSettingsTabs
        onSettingsSectionChange={setSettingsTab}
        orderCount={orders.length}
        inProgressOrderCount={activeOrders}
        savedAddressCount={savedAddresses.length}
        unreadNotificationCount={unreadCount}
        ordersContent={<CustomerOrdersClient orders={orders} initialReviews={reviews} userId={user.id} customerName={user.name || user.email || "Customer"} compactRows={compactRows} />}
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
