import type { OrderRecord, OrderStatus } from "../orders.types";
import { money } from "../../../shared/lib/formatters";
import { OrderMetaRow } from "./OrderMetaRow";
import { OrderItemsList } from "./OrderItemsList";
import { EditableOrderStatus } from "./EditableOrderStatus";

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
  return <article className="rounded-2xl border border-color_3 bg-color_1 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <button type="button" onClick={onToggleExpanded} aria-expanded={expanded} className="min-w-0 flex-1 text-left">
        <p className="font-semibold">Order #{order.id.slice(0, 8)}</p>
        <p className="mt-1 text-xs text-color_5">{order.customer_name} · {order.customer_email}</p>
      </button>
      <div className="flex shrink-0 items-center gap-3">
        <EditableOrderStatus status={order.status} onChange={onStatusChange} disabled={busy} />
        <strong>{money(order.total)}</strong>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <OrderMetaRow label="Items">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</OrderMetaRow>
      <OrderMetaRow label="Shipping">{order.shipping ? money(order.shipping) : "Free"}</OrderMetaRow>
      <button type="button" onClick={onDelete} disabled={busy} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 disabled:opacity-50">Delete</button>
    </div>
    {expanded && <div className="mt-4 border-t border-color_3 pt-3"><OrderItemsList items={order.items} /><p className="mt-3 text-xs leading-5 text-color_5">Deliver to: {order.address}</p></div>}
  </article>;
}
