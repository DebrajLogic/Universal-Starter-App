import type { Dispatch, SetStateAction } from "react";
import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import type { DashboardTab } from "../types";
import { MyAccount, type MyAccountSettingsSection } from "@/mini-apps/ecommerce/features/my-account/MyAccount";
import { CustomerOrdersClient } from "@/mini-apps/ecommerce/features/orders/components/CustomerOrdersClient";
import type { OrderRecord } from "@/mini-apps/ecommerce/features/orders/orders.types";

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

export function Account(props: AccountViewProps) {
  const section = props.activeTab === "account-overview" ? "overview"
    : props.activeTab === "account-orders" ? "orders"
    : props.activeTab === "account-notifications" ? "notifications" : "settings";
  const settingsSection: MyAccountSettingsSection =
    props.activeSubTab === "settings-appearance" ? "appearance"
    : props.activeSubTab === "settings-security" ? "security"
    : props.activeSubTab === "settings-notifications" ? "notifications" : "general";
  const orders: OrderRecord[] = props.accountOrders.map(order => ({
    id: order.id,
    user_id: props.data.currentUser.id,
    customer_name: props.data.currentUser.name,
    customer_email: props.data.currentUser.email,
    items: order.items,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    status: order.status,
    address: order.address,
    created_at: order.createdAt,
  }));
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
      showSettingsTabs
      orderCount={props.data.accountOrders.length}
      inProgressOrderCount={inProgressOrderCount}
      savedAddressCount={props.savedAddresses.length}
      unreadNotificationCount={props.unreadNotificationCount}
      ordersContent={
        <CustomerOrdersClient
          orders={orders}
          initialReviews={props.data.accountReviews}
          userId={props.data.currentUser.id}
          customerName={props.data.currentUser.name || props.data.currentUser.email || "User"}
          compactRows={props.compactRows}
        />
      }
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
