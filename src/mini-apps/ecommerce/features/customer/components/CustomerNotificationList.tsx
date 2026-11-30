import type { ReactNode } from "react";
import { EmptyState } from "../../../shared/components/EmptyState";

export type CustomerNotification = {
  id: string;
  title: string;
  message: string;
  created_at?: string;
  read_at?: string | null;
  product_name?: string;
  product_image?: string;
  href?: string;
};

export function CustomerNotificationList({
  notifications,
  onMarkRead,
  onDelete,
  renderLink,
}: {
  notifications: CustomerNotification[];
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  renderLink?: (href: string) => ReactNode;
}) {
  if (!notifications.length) return <EmptyState title="You’re all caught up" description="New order updates and account messages will show up here." />;
  return <div className="divide-y divide-color_3">
    {notifications.map(item => <article key={item.id} data-component-id="SA-NOTIFICATION-CARD" className={"flex items-start gap-4 py-4 " + (item.read_at ? "opacity-60" : "")}>
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-color_3 bg-color_3">{item.product_image ? <img src={item.product_image} alt={item.product_name || "Product"} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-color_5">Shop</div>}</div>
      <div data-component-id="SA-NOTIFICATION-CONTENT" className="min-w-0 flex-1"><p className="font-semibold">{item.title}</p><p className="mt-1 text-sm leading-6 text-color_5">{item.product_name ? item.product_name + " · " : ""}{item.message.replace(/order #[a-f0-9]{8}/i, "order")}</p><p className="mt-1 text-xs text-color_5">{item.created_at ? new Date(item.created_at).toLocaleString() : "Just now"}</p>{item.href && renderLink?.(item.href)}</div>
      <div data-component-id="SA-NOTIFICATION-ACTIONS" className="flex shrink-0 flex-col gap-1">{!item.read_at && <button type="button" onClick={() => onMarkRead(item.id)} className="rounded-lg border border-color_3 px-3 py-2 text-xs">Mark read</button>}<button type="button" onClick={() => onDelete(item.id)} className="rounded-lg border border-color_3 px-3 py-2 text-xs text-red-500">Delete</button></div>
    </article>)}
  </div>;
}
