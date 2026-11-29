import type { OrderRecord, OrderStatus } from "../orders.types";

const STATUSES: OrderStatus[] = ["placed", "processing", "shipped", "delivered", "cancelled"];

export function OrderStatusCounts({ orders }: { orders: OrderRecord[] }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
    {STATUSES.map(status => <div key={status} className="rounded-xl bg-color_2 p-4">
      <p className="text-xs capitalize text-color_5">{status}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{orders.filter(order => order.status === status).length}</p>
    </div>)}
  </div>;
}
