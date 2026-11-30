"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, LayoutDashboard, Settings, ShoppingBag, UserRound } from "lucide-react";
import { AccountSecurity, AuthSignOutButton, ThemeStudio, notify, notifications } from "@/MainApp";
import type { AuthUser, AppNotification } from "@/MainApp";
import type { OrderRecord } from "../../orders/orders.types";
import type { Review } from "../../../shared/types";
import { CustomerAccountHeader } from "./CustomerAccountHeader";
import { CustomerOrderMetrics } from "./CustomerOrderMetrics";
import { CustomerNotificationList } from "./CustomerNotificationList";
import { RecentOrderRow } from "../../orders/components/RecentOrderRow";
import { CustomerOrdersClient } from "../../orders/components/CustomerOrdersClient";
import { EmptyState } from "../../../shared/components/EmptyState";
import { Shell as DashboardShell } from "@/MainApp/shared/components/dashboard";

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
  const unreadCount = items.filter(item => !item.read_at).length;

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
    settings: { title: "Settings", description: "Manage account security and store appearance." },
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
        label: "Account",
        items: [
          { id: "overview", label: "Overview", icon: LayoutDashboard },
          { id: "orders", label: "My orders", icon: ShoppingBag },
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
      sidebarTop={<CustomerAccountHeader name={user.name || "Customer"} email={user.email || ""} />}
      sidebarFooter={
        <AuthSignOutButton
          onError={message => notify.error(message)}
          redirectTo="/login?next=%2Fecommerce"
          className="w-full rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
        />
      }
      footerSlot={<div className="flex items-center justify-between"><span>ShopCraft · Customer account</span><span>Orders and account settings</span></div>}
    >
      <div className="rounded-2xl bg-color_2 p-5 sm:p-6">
        {activeTab === "notifications" ? (
          <>
            <h2 className="font-serif text-3xl">Notifications</h2>
            <p className="mt-2 text-sm text-color_5">Order updates and account messages.</p>
            <div className="mt-5">
              <CustomerNotificationList
                notifications={items}
                onMarkRead={id => void markRead(id)}
                onDelete={id => void remove(id)}
                renderLink={href => <Link href={href} className="mt-2 inline-block text-xs font-semibold text-color_6 underline">Open</Link>}
              />
            </div>
          </>
        ) : activeTab === "settings" ? (
          <>
            <h2 className="font-serif text-3xl">Settings</h2>
            <p className="mt-2 text-sm text-color_5">Manage account security and store appearance.</p>
            <div className="mt-6">
              <AccountSecurity redirectTo="/ecommerce" onNotice={(type, message) => type === "success" ? notify.success(message) : notify.error(message)} />
            </div>
            <div className="mt-8 border-t border-color_3 pt-6">
              <ThemeStudio />
            </div>
          </>
        ) : activeTab === "orders" ? (
          <CustomerOrdersClient orders={orders} initialReviews={reviews} userId={user.id} customerName={user.name || user.email || "Customer"} />
        ) : (
          <>
            <CustomerOrderMetrics orders={orders} />
            <div className="mt-7">
              <h2 className="font-semibold">Recent orders</h2>
              {orders.length ? (
                <div className="mt-2">
                  {orders.slice(0, 5).map(order => (
                    <RecentOrderRow key={order.id} order={order} dateLabel={order.created_at ? new Date(order.created_at).toLocaleDateString() : "Date unavailable"} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="Your first order will show up here"
                  description="Explore the store and find something you like."
                  action={<Link href="/ecommerce" className="underline">Browse products</Link>}
                />
              )}
              <button type="button" onClick={() => setActiveTab("orders")} className="mt-4 text-sm underline">View all orders</button>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
