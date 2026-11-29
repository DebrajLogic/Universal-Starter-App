import type { OrderStatus } from "../../orders/orders.types";

const STATUSES: OrderStatus[] = ["placed", "processing", "shipped", "delivered", "cancelled"];

export function OrderStatusBreakdown({ counts }: { counts: Record<OrderStatus, number> }) {
  return <section className="rounded-2xl bg-color_2 p-5">
    <h3 className="font-semibold">Order status</h3>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {STATUSES.map(status => <div key={status} className="rounded-xl bg-color_3 p-4">
        <p className="text-xs capitalize text-color_5">{status}</p>
        <p className="mt-2 text-2xl font-semibold tabular-nums">{Math.max(0, counts[status] || 0)}</p>
      </div>)}
    </div>
  </section>;
}
