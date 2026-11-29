import type { OrderRecord } from "../orders.types";
import { money } from "../../../shared/lib/formatters";
import { OrderProgress, StatusPill } from "./OrderStatus";

export function RecentOrderRow({ order, dateLabel, onOpen }: { order: OrderRecord; dateLabel: string; onOpen?: () => void }) {
  return <article className="flex flex-wrap items-center justify-between gap-3 border-b border-color_3 py-4 text-sm last:border-0">
    <div className="min-w-0 flex-1">
      <p className="font-medium">{order.items[0]?.name || "Order"}{order.items.length > 1 ? " + " + (order.items.length - 1) + " more" : ""}</p>
      <p className="mt-1 text-xs text-color_5">{dateLabel} · {order.items.length} items</p>
      {order.status !== "delivered" && order.status !== "cancelled" && <OrderProgress status={order.status} />}
    </div>
    <div className="flex items-center gap-3"><StatusPill status={order.status} /><strong>{money(order.total)}</strong>{onOpen && <button type="button" onClick={onOpen} className="text-xs underline">View</button>}</div>
  </article>;
}
