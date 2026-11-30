import type { OrderRecord, OrderStatus } from "../orders.types";
import { money } from "../../../shared/lib/formatters";
import { OrderMetaRow } from "./OrderMetaRow";
import { OrderStatusSelect } from "./OrderStatusSelect";
import { OrderItemsList } from "./OrderItemsList";
import { StatusPill } from "./OrderStatus";

export function OrderAdminCard({
  order, busy = false, expanded = false, onStatusChange, onToggleExpanded, onDelete,
}: {
  order: OrderRecord;
  busy?: boolean;
  expanded?: boolean;
  onStatusChange: (status: OrderStatus) => void;
  onToggleExpanded: () => void;
  onDelete: () => void;
}) {
  return <article className="rounded-2xl border border-color_3 bg-color_1 p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-color_6/50 hover:shadow-md sm:p-5">
    <button type="button" onClick={onToggleExpanded} aria-expanded={expanded} className="flex w-full flex-wrap items-center justify-between gap-3 text-left">
      <div><p className="font-semibold">Order #{order.id.slice(0, 8)}</p><p className="mt-1 text-xs text-color_5">{order.customer_name} · {order.customer_email}</p></div>
      <div className="flex items-center gap-3"><StatusPill status={order.status} /><strong>{money(order.total)}</strong></div>
    </button>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <OrderMetaRow label="Items">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</OrderMetaRow>
      <OrderMetaRow label="Shipping">{order.shipping ? money(order.shipping) : "Free"}</OrderMetaRow>
      <div className="flex items-center gap-2"><OrderStatusSelect status={order.status} onChange={onStatusChange} disabled={busy} /><button type="button" onClick={onDelete} disabled={busy} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 disabled:opacity-50">Delete</button></div>
    </div>
    {expanded && <div className="mt-4 border-t border-color_3 pt-3"><OrderItemsList items={order.items} /><p className="mt-3 text-xs leading-5 text-color_5">Deliver to: {order.address}</p></div>}
  </article>;
}
