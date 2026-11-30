import type { ReactNode } from "react";
import { ArrowUpRight, Bell, Check, CheckCheck, Trash2 } from "lucide-react";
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
  if (!notifications.length) {
    return (
      <div className="rounded-2xl border border-dashed border-color_3 bg-color_1/60 px-5 py-10 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-color_3 text-color_5"><Bell size={18} /></span>
        <p className="mt-3 text-sm font-semibold">You’re all caught up</p>
        <p className="mt-1 text-xs text-color_5">New order updates and account messages will show up here.</p>
      </div>
    );
  }

  return (
    <div data-component-id="SA-NOTIFICATIONS-LIST" className="space-y-3">
      {notifications.map((item) => {
        const unread = !item.read_at;
        return (
          <article
            key={item.id}
            data-component-id="SA-NOTIFICATION-CARD"
            className={"group flex gap-3 rounded-2xl border p-3 transition-colors sm:gap-4 sm:p-4 " + (
              unread
                ? "border-color_6/25 bg-color_1 shadow-sm"
                : "border-color_3 bg-color_1/55 opacity-80 hover:opacity-100"
            )}
          >
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-color_3 bg-color_2 sm:h-12 sm:w-12">
              {item.product_image
                ? <img src={item.product_image} alt={item.product_name || "Product"} className="h-full w-full object-cover" />
                : <span className="flex h-full items-center justify-center text-color_5"><Bell size={17} /></span>}
              {unread && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-color_6 ring-2 ring-color_1" />}
            </div>

            <div data-component-id="SA-NOTIFICATION-CONTENT" className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold">{item.title}</p>
                {unread && <span className="rounded-full bg-color_6/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-color_6">New</span>}
              </div>
              <p className="mt-1 text-xs leading-5 text-color_5">
                {item.product_name ? item.product_name + " · " : ""}
                {item.message.replace(/order #[a-f0-9]{8}/i, "order")}
              </p>
              <p className="mt-2 text-[10px] text-color_5">
                {item.created_at ? new Date(item.created_at).toLocaleString() : "Just now"}
              </p>
              {item.href && renderLink?.(item.href)}
            </div>

            <div data-component-id="SA-NOTIFICATION-ACTIONS" className="flex shrink-0 flex-col items-end gap-1.5">
              {unread && (
                <button
                  type="button"
                  onClick={() => onMarkRead(item.id)}
                  aria-label="Mark notification as read"
                  title="Mark as read"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-color_3 px-2.5 text-[10px] font-semibold text-color_5 transition hover:border-color_6/40 hover:bg-color_2 hover:text-color_4"
                >
                  <CheckCheck size={13} /><span className="hidden sm:inline">Mark read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label="Delete notification"
                title="Delete notification"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10px] font-semibold text-color_5 transition hover:bg-red-500/10 hover:text-red-600"
              >
                <Trash2 size={13} /><span className="hidden sm:inline">Delete</span>
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
