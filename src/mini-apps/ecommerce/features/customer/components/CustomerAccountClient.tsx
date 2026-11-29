"use client";
import { useState } from "react";
import Link from "next/link";
import { AccountSecurity, AuthSignOutButton, ThemeStudio, notify, notifications } from "@/MainApp";
import type { AuthUser, AppNotification } from "@/MainApp";
import type { OrderRecord } from "../../orders/orders.types";
import { CustomerAccountHeader } from "./CustomerAccountHeader";
import { CustomerOrderMetrics } from "./CustomerOrderMetrics";
import { CustomerNotificationList } from "./CustomerNotificationList";
import { RecentOrderRow } from "../../orders/components/RecentOrderRow";
import { EmptyState } from "../../../shared/components/EmptyState";

type Tab = "overview" | "notifications" | "settings";
export function CustomerAccountClient({ user, orders, initialNotifications, tab }: { user: AuthUser; orders: OrderRecord[]; initialNotifications: AppNotification[]; tab: Tab }) {
  const [items, setItems] = useState(initialNotifications);
  async function markRead(id: string) {
    try { await notifications.markRead(id); setItems(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item)); }
    catch (error) { notify.error(error instanceof Error ? error.message : "Could not mark notification as read."); }
  }
  async function remove(id: string) {
    try { await notifications.remove(id); setItems(current => current.filter(item => item.id !== id)); }
    catch (error) { notify.error(error instanceof Error ? error.message : "Could not delete notification."); }
  }
  return <section className="py-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Your space</p><h1 className="mt-2 font-serif text-4xl">Hello, {user.name?.split(" ")[0] || "there"}.</h1><p className="mt-2 text-sm text-color_5">Your orders and account details, all in one place.</p>
    <div className="mt-7 grid gap-6 lg:grid-cols-[260px_1fr]"><aside className="h-fit rounded-2xl bg-color_2 p-5"><CustomerAccountHeader name={user.name || "Customer"} email={user.email || ""} /><nav className="mt-4 space-y-1 text-sm"><Link href="/ecommerce/dashboard" aria-current={tab === "overview" ? "page" : undefined} className={"block rounded-lg px-3 py-2.5 " + (tab === "overview" ? "bg-color_3 font-medium" : "hover:bg-color_3")}>Overview</Link><Link href="/ecommerce/orders" className="block rounded-lg px-3 py-2.5 hover:bg-color_3">My orders</Link><Link href="/ecommerce/dashboard/notifications" aria-current={tab === "notifications" ? "page" : undefined} className={"flex justify-between rounded-lg px-3 py-2.5 " + (tab === "notifications" ? "bg-color_3 font-medium" : "hover:bg-color_3")}>Notifications{items.some(item => !item.read_at) && <span className="rounded-full bg-color_6 px-2 py-0.5 text-[10px] text-white">{items.filter(item => !item.read_at).length}</span>}</Link><Link href="/ecommerce/dashboard/settings" aria-current={tab === "settings" ? "page" : undefined} className={"block rounded-lg px-3 py-2.5 " + (tab === "settings" ? "bg-color_3 font-medium" : "hover:bg-color_3")}>Settings</Link><AuthSignOutButton onError={message => notify.error(message)} redirectTo="/login?next=%2Fecommerce" className="w-full rounded-lg px-3 py-2.5 text-left text-red-600 hover:bg-red-50" /></nav></aside>
    <div className="min-w-0 rounded-2xl bg-color_2 p-5 sm:p-6">
      {tab === "notifications" ? <><h2 className="font-serif text-3xl">Notifications</h2><p className="mt-2 text-sm text-color_5">Order updates and account messages.</p><div className="mt-5"><CustomerNotificationList notifications={items} onMarkRead={id => void markRead(id)} onDelete={id => void remove(id)} renderLink={href => <Link href={href} className="mt-2 inline-block text-xs font-semibold text-color_6 underline">Open</Link>} /></div></>
      : tab === "settings" ? <><h2 className="font-serif text-3xl">Settings</h2><p className="mt-2 text-sm text-color_5">Manage account security and store appearance.</p><div className="mt-6"><AccountSecurity redirectTo="/ecommerce" onNotice={(type, message) => type === "success" ? notify.success(message) : notify.error(message)} /></div><div className="mt-8 border-t border-color_3 pt-6"><ThemeStudio /></div></>
      : <><CustomerOrderMetrics orders={orders} /><div className="mt-7"><h2 className="font-semibold">Recent orders</h2>{orders.length ? <div className="mt-2">{orders.slice(0,5).map(order => <RecentOrderRow key={order.id} order={order} dateLabel={order.created_at ? new Date(order.created_at).toLocaleDateString() : "Date unavailable"} />)}</div> : <EmptyState title="Your first order will show up here" description="Explore the store and find something you like." action={<Link href="/ecommerce" className="underline">Browse products</Link>} />}<Link href="/ecommerce/orders" className="mt-4 inline-block text-sm underline">View all orders</Link></div></>}
    </div></div></section>;
}
