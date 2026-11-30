"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/mini-apps/ecommerce/features/orders/orders.actions";
import type { OrderStatus } from "@/mini-apps/ecommerce/features/orders/orders.types";

const STATUSES: OrderStatus[] = ["placed", "processing", "shipped", "delivered", "cancelled"];
const STATUS_STYLES: Record<OrderStatus, string> = {
  delivered: "bg-emerald-500/10 text-emerald-600",
  cancelled: "bg-red-500/10 text-red-600",
  shipped: "bg-blue-500/10 text-blue-600",
  processing: "bg-amber-500/10 text-amber-600",
  placed: "bg-color_3 text-color_5",
};

export function DashboardLabOrderStatus({ id, initialStatus }: { id: string; initialStatus: OrderStatus }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function changeStatus(next: OrderStatus) {
    if (next === status) { setEditing(false); return; }
    setBusy(true);
    setError("");
    try {
      await updateOrderStatus(id, next);
      setStatus(next);
      setEditing(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      {editing ? (
        <select
          autoFocus
          aria-label="Change order status"
          value={status}
          disabled={busy}
          onChange={(event) => void changeStatus(event.target.value as OrderStatus)}
          onBlur={() => { if (!busy) setEditing(false); }}
          className={"rounded-full border-0 px-2 py-1 text-[10px] font-semibold capitalize outline-none ring-1 ring-color_6 " + STATUS_STYLES[status]}
        >
          {STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => setEditing(true)}
          title="Click to change order status"
          className={"rounded-full px-2 py-1 text-[10px] font-semibold capitalize transition hover:ring-2 hover:ring-color_6/40 disabled:opacity-50 " + STATUS_STYLES[status]}
        >
          {status}
        </button>
      )}
      {error && <span role="alert" className="max-w-40 text-[10px] text-red-600">{error}</span>}
    </div>
  );
}
