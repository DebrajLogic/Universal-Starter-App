import type { OrderRecord } from "../orders.types";
import { money } from "../../../shared/lib/formatters";
import { OrderItemsList } from "./OrderItemsList";
import { OrderProgress, StatusPill } from "./OrderStatus";

export function CustomerOrderCard({
  order,
  expanded = false,
  onToggle,
}: {
  order: OrderRecord;
  expanded?: boolean;
  onToggle: () => void;
}) {
  return <article className="rounded-2xl border border-color_3 bg-color_1 p-4 sm:p-5">
    <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex w-full flex-wrap items-center justify-between gap-3 text-left">
      <div><p className="font-semibold">Order #{order.id.slice(0, 8)}</p><p className="mt-1 text-xs text-color_5">{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</p></div>
      <div className="flex items-center gap-3"><StatusPill status={order.status} /><strong>{money(order.total)}</strong></div>
    </button>
    {order.status !== "delivered" && order.status !== "cancelled" && <OrderProgress status={order.status} />}
    {expanded && <div className="mt-4 border-t border-color_3 pt-3"><OrderItemsList items={order.items} /><div className="mt-3 space-y-2 border-t border-color_3 pt-3 text-sm"><div className="flex justify-between"><span className="text-color_5">Subtotal</span><span>{money(order.subtotal)}</span></div><div className="flex justify-between"><span className="text-color_5">Shipping</span><span>{order.shipping ? money(order.shipping) : "Free"}</span></div><div className="flex justify-between font-semibold"><span>Total</span><span>{money(order.total)}</span></div></div><p className="mt-3 text-xs text-color_5">Deliver to: {order.address}</p></div>}
  </article>;
}
