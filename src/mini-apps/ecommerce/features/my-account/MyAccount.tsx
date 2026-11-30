"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Profile } from "./components/Profile";
import { Notifications, type AccountNotification } from "./components/Notifications";
import { Security } from "./components/Security";
import { Appearance } from "./components/Appearance";
import { notify } from "@/shared/plugins/toast/ToastPlugin";

export type MyAccountSection = "overview" | "orders" | "notifications" | "settings";
export type MyAccountSettingsSection = "general" | "appearance" | "security" | "notifications";

export type MyAccountProps = {
  user: { name: string; email: string; role: string };
  section: MyAccountSection;
  settingsSection?: MyAccountSettingsSection;
  orderCount: number;
  inProgressOrderCount: number;
  savedAddressCount: number;
  unreadNotificationCount: number;
  ordersContent?: ReactNode;
  notifications: AccountNotification[];
  compactRows: boolean;
  onCompactRowsChange: (enabled: boolean) => void;
  emailUpdates: boolean;
  orderAlerts: boolean;
  onEmailUpdatesChange: (enabled: boolean) => void;
  onOrderAlertsChange: (enabled: boolean) => void;
  onMarkNotificationRead: (id: string) => void;
  onDeleteNotification: (id: string) => void;
  showSettingsTabs?: boolean;
  onSettingsSectionChange?: (section: MyAccountSettingsSection) => void;
};

const settingsTabs: { id: MyAccountSettingsSection; label: string }[] = [
  { id: "general", label: "General" },
  { id: "appearance", label: "Appearance" },
  { id: "security", label: "Security" },
  { id: "notifications", label: "Notifications" },
];

export function MyAccount({
  user, section, settingsSection = "general", orderCount, inProgressOrderCount,
  savedAddressCount, unreadNotificationCount, ordersContent, notifications,
  compactRows, onCompactRowsChange, emailUpdates, orderAlerts,
  onEmailUpdatesChange, onOrderAlertsChange, onMarkNotificationRead, onDeleteNotification,
  showSettingsTabs = false, onSettingsSectionChange,
}: MyAccountProps) {
  const [notificationFilter, setNotificationFilter] = useState<"all" | "unread">("all");
  const [localSettingsSection, setLocalSettingsSection] = useState<MyAccountSettingsSection>("general");
  const activeSettingsSection = onSettingsSectionChange ? settingsSection : localSettingsSection;
  const visibleNotifications = notifications.filter(item =>
    notificationFilter === "all" || !item.read_at
  );

  const page = {
    overview: { title: "Overview", description: "Your account details and activity, all in one place." },
    orders: { title: "My Orders", description: "Your order history and delivery details." },
    notifications: { title: "Notifications", description: "Your account notifications and updates." },
    settings: { title: "Settings", description: "Manage your account preferences and security." },
  }[section];

  return (
    <section data-component-id="ECOM-MY-ACCOUNT" className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">My Account</p>
        <h2 className="mt-1 text-lg font-bold">{page.title}</h2>
        <p className="mt-1 text-sm text-color_5">{page.description}</p>
      </div>

      {section === "overview" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(240px,0.8fr)]">
          <article data-component-id="ECOM-ACCOUNT-PROFILE-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
            <Profile variant="card" name={user.name} email={user.email} role={user.role.replace(/_/g, " ")} />
            <div className="grid gap-4 pt-5 sm:grid-cols-2">
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Full name</p><p className="mt-1 text-sm font-semibold">{user.name}</p></div>
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Email address</p><p className="mt-1 break-all text-sm font-semibold">{user.email || "—"}</p></div>
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Account role</p><p className="mt-1 text-sm font-semibold capitalize">{user.role.replace(/_/g, " ")}</p></div>
              <div><p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Orders placed</p><p className="mt-1 text-sm font-semibold">{orderCount}</p></div>
            </div>
          </article>
          <article data-component-id="ECOM-ACCOUNT-SNAPSHOT-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <h3 className="text-sm font-bold">Account snapshot</h3>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">Total orders</span><strong className="text-lg">{orderCount}</strong></div>
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">In progress</span><strong className="text-lg">{inProgressOrderCount}</strong></div>
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">Saved addresses</span><strong className="text-lg">{savedAddressCount}</strong></div>
              <div className="flex items-center justify-between"><span className="text-xs text-color_5">Unread notifications</span><strong className="text-lg">{unreadNotificationCount}</strong></div>
            </div>
          </article>
        </div>
      )}

      {section === "orders" && (
        <div data-component-id="ECOM-MY-ORDERS" className="space-y-3">
          {ordersContent || <div className="rounded-2xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">No orders yet.</div>}
        </div>
      )}

      {section === "notifications" && (
        <div data-component-id="ECOM-MY-NOTIFICATIONS" className="rounded-2xl border border-color_3 bg-color_2 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-sm font-bold">Your notifications</h3><p className="mt-1 text-xs text-color_5">{unreadNotificationCount} unread messages</p></div>
            <span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-semibold">{visibleNotifications.length} shown</span>
          </div>
          <div className="mb-4 flex gap-2 border-b border-color_3 pb-3">
            <button type="button" onClick={() => setNotificationFilter("all")} className={"rounded-full px-3 py-2 text-xs font-semibold " + (notificationFilter === "all" ? "bg-color_6 text-white" : "bg-color_1 text-color_5")}>All notifications</button>
            <button type="button" onClick={() => setNotificationFilter("unread")} className={"rounded-full px-3 py-2 text-xs font-semibold " + (notificationFilter === "unread" ? "bg-color_6 text-white" : "bg-color_1 text-color_5")}>Unread</button>
          </div>
          <Notifications
            notifications={visibleNotifications}
            onMarkRead={onMarkNotificationRead}
            onDelete={onDeleteNotification}
            renderLink={href => <Link href={href} className="mt-2 inline-block text-xs font-semibold text-color_6 underline">Open</Link>}
          />
        </div>
      )}

      {section === "settings" && (
        <div className="space-y-4">
          {showSettingsTabs && (
            <div className="flex flex-wrap gap-2 border-b border-color_3 pb-3">
              {settingsTabs.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSettingsSectionChange ? onSettingsSectionChange(item.id) : setLocalSettingsSection(item.id)}
                  aria-pressed={activeSettingsSection === item.id}
                  className={"rounded-full px-3 py-2 text-xs font-semibold transition " + (activeSettingsSection === item.id ? "bg-color_6 text-white" : "bg-color_1 text-color_5 hover:text-color_4")}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {activeSettingsSection === "general" && (
            <div data-component-id="ECOM-GENERAL-PREFERENCES" className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5">
              <h3 className="text-sm font-bold">General preferences</h3>
              <p className="mt-1 text-xs text-color_5">Choose how information appears in your dashboard.</p>
              <label className="mt-4 flex items-center justify-between gap-4 border-t border-color_3 py-4">
                <span><strong className="block text-sm">Compact data rows</strong><span className="mt-1 block text-xs text-color_5">Use tighter spacing in list views.</span></span>
                <input type="checkbox" checked={compactRows} onChange={event => onCompactRowsChange(event.target.checked)} className="h-4 w-4 accent-[var(--color-color_6)]" />
              </label>
            </div>
          )}
          {activeSettingsSection === "appearance" && <div data-component-id="ECOM-APPEARANCE-SETTINGS"><Appearance /></div>}
          {activeSettingsSection === "security" && (
            <div data-component-id="ECOM-ACCOUNT-SECURITY">
              <Security redirectTo="/login" onNotice={(type, message) => type === "success" ? notify.success(message) : notify.error(message)} />
            </div>
          )}
          {activeSettingsSection === "notifications" && (
            <div data-component-id="ECOM-NOTIFICATION-PREFERENCES" className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5">
              <h3 className="text-sm font-bold">Notification preferences</h3>
              <p className="mt-1 text-xs text-color_5">Choose which account alerts you receive. Changes save when you switch an option.</p>
              <div className="mt-4 divide-y divide-color_3">
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-4 transition hover:bg-color_1">
                  <span><strong className="block text-sm">Store updates</strong><span className="mt-1 block text-xs text-color_5">News and product updates.</span></span>
                  <input type="checkbox" checked={emailUpdates} onChange={event => onEmailUpdatesChange(event.target.checked)} className="peer sr-only" />
                  <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-color_3 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-color_6 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-color_6/40" />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-4 transition hover:bg-color_1">
                  <span><strong className="block text-sm">Order alerts</strong><span className="mt-1 block text-xs text-color_5">A notification when an order status changes.</span></span>
                  <input type="checkbox" checked={orderAlerts} onChange={event => onOrderAlertsChange(event.target.checked)} className="peer sr-only" />
                  <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-color_3 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-color_6 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-color_6/40" />
                </label>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
