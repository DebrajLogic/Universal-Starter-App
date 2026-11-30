import type { Dispatch, ReactNode, SetStateAction } from "react";
import { ChevronDown } from "lucide-react";
import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import type { DashboardTab } from "../types";
import { MyAccount, type MyAccountSettingsSection } from "@/mini-apps/ecommerce/features/my-account/MyAccount";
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
  setCompactRows: (enabled: boolean) => void;
  emailUpdates: boolean;
  setEmailUpdates: (enabled: boolean) => void;
  orderAlerts: boolean;
  setOrderAlerts: (enabled: boolean) => void;
  markAccountNotificationRead: (id: string) => Promise<void>;
  removeAccountNotification: (id: string) => Promise<void>;
};

function AdminOrdersContent({ orders, expandedOrderId, setExpandedOrderId, compactRows }: {
  orders: DashboardLabData["accountOrders"];
  expandedOrderId: string | null;
  setExpandedOrderId: Dispatch<SetStateAction<string | null>>;
  compactRows: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-color_5">{orders.length} {orders.length === 1 ? "order" : "orders"} in this view</p>
      </div>
      {orders.length ? orders.map(order => {
        const expanded = expandedOrderId === order.id;
        return (
          <article key={order.id} className={"overflow-hidden rounded-2xl border transition " + (expanded ? "border-color_6/50 bg-color_2" : "border-color_3 bg-color_2/60")}>
            <button type="button" onClick={() => setExpandedOrderId(current => current === order.id ? null : order.id)} aria-expanded={expanded} className={"flex w-full flex-wrap items-center justify-between gap-3 text-left transition-colors hover:bg-color_1/60 " + (compactRows ? "p-3" : "p-4 sm:p-5")}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">Order #{order.id.slice(0, 8)}</p>
                <p className="mt-1 text-xs text-color_5">{dateLabel(order.createdAt)} · {order.itemCount} {order.itemCount === 1 ? "item" : "items"}</p>
                <div className="mt-3 flex items-center gap-2">
                  {order.items.slice(0, 3).map((item, index) => <ProductThumb key={item.name + index} name={item.name} image={item.image} size="h-10 w-10" />)}
                  {order.items.length > 3 && <span className="text-xs text-color_5">+{order.items.length - 3} more</span>}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={order.status} />
                <strong className="whitespace-nowrap text-sm">{money(order.total)}</strong>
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
  );
}

export function Account(props: AccountViewProps) {
  const section = props.activeTab === "account-overview" ? "overview"
    : props.activeTab === "account-orders" ? "orders"
    : props.activeTab === "account-notifications" ? "notifications" : "settings";
  const settingsSection: MyAccountSettingsSection =
    props.activeSubTab === "settings-appearance" ? "appearance"
    : props.activeSubTab === "settings-security" ? "security"
    : props.activeSubTab === "settings-notifications" ? "notifications" : "general";
  const inProgressOrderCount = props.data.accountOrders.filter(order =>
    ["placed", "processing", "shipped"].includes(order.status)
  ).length;

  return (
    <MyAccount
      user={{
        name: props.data.currentUser.name || "User",
        email: props.data.currentUser.email || "",
        role: props.data.currentUser.role,
      }}
      section={section}
      settingsSection={settingsSection}
      orderCount={props.data.accountOrders.length}
      inProgressOrderCount={inProgressOrderCount}
      savedAddressCount={props.savedAddresses.length}
      unreadNotificationCount={props.unreadNotificationCount}
      ordersContent={<AdminOrdersContent orders={props.accountOrders} expandedOrderId={props.expandedOrderId} setExpandedOrderId={props.setExpandedOrderId} compactRows={props.compactRows} />}
      notifications={props.visibleNotifications}
      compactRows={props.compactRows}
      onCompactRowsChange={props.setCompactRows}
      emailUpdates={props.emailUpdates}
      orderAlerts={props.orderAlerts}
      onEmailUpdatesChange={props.setEmailUpdates}
      onOrderAlertsChange={props.setOrderAlerts}
      onMarkNotificationRead={id => void props.markAccountNotificationRead(id)}
      onDeleteNotification={id => void props.removeAccountNotification(id)}
    />
  );
}
