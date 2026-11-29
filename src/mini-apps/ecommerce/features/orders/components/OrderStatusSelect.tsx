// Controlled order status selector for admin order tools.
import type { OrderStatus } from "../orders.types";

const STATUSES: OrderStatus[] = [
  "placed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export function OrderStatusSelect({
  status,
  onChange,
  disabled = false,
}: {
  status: OrderStatus;
  onChange: (status: OrderStatus) => void;
  disabled?: boolean;
}) {
  return (
    <select
      value={status}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as OrderStatus)}
      aria-label="Order status"
      className="rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm outline-none focus:border-color_6 disabled:opacity-50"
    >
      {STATUSES.map((value) => (
        <option key={value} value={value}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </option>
      ))}
    </select>
  );
}
