import type { OrderStatus } from "../orders.types";

const STATUSES: Array<"all" | OrderStatus> = ["all", "placed", "processing", "shipped", "delivered", "cancelled"];

export function OrderStatusFilter({
  value,
  onChange,
}: {
  value: "all" | OrderStatus;
  onChange: (value: "all" | OrderStatus) => void;
}) {
  return <label className="flex items-center gap-2 text-xs text-color_5">
    Status
    <select value={value} onChange={event => onChange(event.target.value as "all" | OrderStatus)} className="rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm text-color_4">
      {STATUSES.map(status => <option key={status} value={status}>{status === "all" ? "All orders" : status[0].toUpperCase() + status.slice(1)}</option>)}
    </select>
  </label>;
}
