"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/mini-apps/ecommerce/features/orders/orders.actions";
import type { OrderStatus } from "@/mini-apps/ecommerce/features/orders/orders.types";
import { notify } from "@/shared/plugins/toast/ToastPlugin";

const STATUSES: OrderStatus[] = ["placed", "processing", "shipped", "delivered", "cancelled"];
const STATUS_STYLES: Record<OrderStatus, string> = {
  placed: "bg-blue-500/10 text-blue-600",
  processing: "bg-amber-500/10 text-amber-600",
  shipped: "bg-violet-500/10 text-violet-600",
  delivered: "bg-emerald-500/10 text-emerald-600",
  cancelled: "bg-red-500/10 text-red-600",
};

export function DashboardLabOrderStatus({ id, initialStatus }: { id: string; initialStatus: OrderStatus }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function changeStatus(next: OrderStatus) {
    setEditing(false);
    if (next === status) return;
    setBusy(true);
    setError("");
    try {
      await updateOrderStatus(id, next);
      setStatus(next);
      notify.success("Order status changed to " + next + ".");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not update this order.";
      setError(message);
      notify.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-component-id="SA-ORDER-STATUS-CONTROL" className="relative inline-flex">
      <button
        type="button"
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={editing}
        onClick={(event) => { event.stopPropagation(); setEditing((value) => !value); }}
        title="Click to change order status"
        className={"rounded-full px-2 py-1 text-[10px] font-semibold capitalize transition cursor-pointer hover:ring-2 hover:ring-color_6/40 disabled:cursor-not-allowed disabled:opacity-50 " + STATUS_STYLES[status]}
      >
        {busy ? "Saving…" : status}
      </button>
      {editing && (
        <>
          <button type="button" aria-label="Close status menu" className="fixed inset-0 z-30 cursor-default" onClick={(event) => { event.stopPropagation(); setEditing(false); }} />
          <div role="menu" className="absolute left-0 top-full z-40 mt-2 min-w-36 rounded-xl border border-color_3 bg-color_2 p-1.5 shadow-xl" onClick={(event) => event.stopPropagation()}>
            {STATUSES.map((value) => (
              <button
                key={value}
                type="button"
                role="menuitem"
                onClick={() => void changeStatus(value)}
                className={"block w-full rounded-lg px-3 py-2 text-left text-xs font-semibold capitalize transition hover:bg-color_3 " + (value === status ? STATUS_STYLES[value] : "text-color_5")}
              >
                {value}
              </button>
            ))}
          </div>
        </>
      )}
      {error && <span role="alert" className="absolute left-0 top-full z-50 mt-2 w-40 rounded-lg bg-red-500/10 p-2 text-[10px] text-red-600">{error}</span>}
    </div>
  );
}
