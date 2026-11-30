"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { OrderStatus } from "../orders.types";

const STATUS_STYLES: Record<OrderStatus, string> = {
  placed: "bg-blue-500/10 text-blue-600",
  processing: "bg-amber-500/10 text-amber-600",
  shipped: "bg-blue-500/10 text-blue-600",
  delivered: "bg-emerald-500/10 text-emerald-600",
  cancelled: "bg-red-500/10 text-red-600",
};

const STATUSES: OrderStatus[] = [
  "placed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export function EditableOrderStatus({
  status,
  onChange,
  disabled = false,
}: {
  status: OrderStatus;
  onChange: (status: OrderStatus) => void;
  disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <select
        autoFocus
        value={status}
        disabled={disabled}
        aria-label="Change order status"
        onChange={(event) => {
          const nextStatus = event.target.value as OrderStatus;
          setEditing(false);
          onChange(nextStatus);
        }}
        onBlur={() => setEditing(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setEditing(false);
        }}
        className={"rounded-full border-0 px-3 py-1.5 text-xs font-semibold capitalize outline-none ring-2 ring-color_6 " + STATUS_STYLES[status]}
      >
        {STATUSES.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setEditing(true)}
      aria-label={"Change order status, current status " + status}
      title="Click to change status"
      className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition hover:ring-2 hover:ring-color_6/30 disabled:cursor-wait disabled:opacity-60 " + STATUS_STYLES[status]}
    >
      {status}
      <ChevronDown size={12} />
    </button>
  );
}
