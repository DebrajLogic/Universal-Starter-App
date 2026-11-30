import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import type { DashboardTab } from "../types";
import { AccountSecurity } from "@/AUTH/components/AccountSecurity";
import { ThemeStudio } from "@/shared/themes/ThemeStudio";
import { notify } from "@/shared/plugins/toast/ToastPlugin";
import { CustomerNotificationList } from "@/mini-apps/ecommerce/features/customer/components/CustomerNotificationList";
import { StatusPill } from "@/mini-apps/ecommerce/features/orders/components/OrderStatus";
import { money, dateLabel, EmptyState, ProductThumb } from "../store/parts";

export type AccountViewProps = {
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
  setEmailUpdates: (enabled: boolean) => void;
  orderAlerts: boolean;
  setOrderAlerts: (enabled: boolean) => void;
  markAccountNotificationRead: (id: string) => Promise<void>;
  removeAccountNotification: (id: string) => Promise<void>;
};

export function Account(props: AccountViewProps) {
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
                    <div className="text-right"><p className="text-sm font-bold">{money(order.total)}</p><span className="mt-1 inline-flex"><StatusPill status={order.status} /></span></div>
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
          <h3 className="text-sm font-bold">Notification preferences</h3><p className="mt-1 text-xs text-color_5">Choose which store alerts appear in this account. Changes save as soon as you switch an option.</p>
          <div className="mt-4 divide-y divide-color_3">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-4 transition hover:bg-color_1"><span><strong className="block text-sm">Store updates</strong><span className="mt-1 block text-xs text-color_5">News and product updates.</span></span><input type="checkbox" checked={emailUpdates} onChange={event => setEmailUpdates(event.target.checked)} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-color_3 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-color_6 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-color_6/40"/></label>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-4 transition hover:bg-color_1"><span><strong className="block text-sm">Order alerts</strong><span className="mt-1 block text-xs text-color_5">A notification when an order status changes.</span></span><input type="checkbox" checked={orderAlerts} onChange={event => setOrderAlerts(event.target.checked)} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-color_3 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-color_6 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-color_6/40"/></label>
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
