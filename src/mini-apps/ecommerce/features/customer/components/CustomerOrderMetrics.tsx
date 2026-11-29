import { MetricCard } from "../../../shared/components/MetricCard";
import type { OrderRecord } from "../../orders/orders.types";

export function CustomerOrderMetrics({ orders, loading = false }: { orders: OrderRecord[]; loading?: boolean }) {
  const active = orders.filter(order => ["placed", "processing", "shipped"].includes(order.status)).length;
  const delivered = orders.filter(order => order.status === "delivered").length;
  const value = (count: number) => loading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-color_3" /> : count;
  return <div className="grid gap-4 sm:grid-cols-3">
    <MetricCard label="Total orders" value={value(orders.length)} />
    <MetricCard label="On the way" value={value(active)} />
    <MetricCard label="Delivered" value={value(delivered)} />
  </div>;
}
