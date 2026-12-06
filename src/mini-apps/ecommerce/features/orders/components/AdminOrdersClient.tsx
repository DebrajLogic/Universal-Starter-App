"use client";

import { useMemo, useState } from "react";
import type { OrderRecord, OrderStatus } from "../orders.types";
import { updateOrderStatus, deleteOrderRecord } from "../orders.actions";
import { EmptyState } from "../../../shared/components/EmptyState";
import { OrderAdminCard } from "./OrderAdminCard";
import { CheckoutNotice } from "../../../shared/components/CheckoutNotice";
import { DashboardCategoryTabs } from "@/MainApp/shared/components/DashboardCategoryTabs";

type OrderFilter = "all" | OrderStatus;

const ORDER_CATEGORIES: Array<{ id: OrderFilter; label: string }> = [
  { id: "all", label: "All orders" },
  { id: "placed", label: "New" },
  { id: "processing", label: "Processing" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

export function AdminOrdersClient({ initialOrders }: { initialOrders: OrderRecord[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const categories = useMemo(() => ORDER_CATEGORIES.map((category) => ({
    ...category,
    count: category.id === "all" ? orders.length : orders.filter((order) => order.status === category.id).length,
  })), [orders]);

  const visibleOrders = orders.filter(order => filter === "all" || order.status === filter);

  async function changeStatus(order: OrderRecord, status: OrderStatus) {
    setBusyId(order.id); setError("");
    try {
      await updateOrderStatus(order.id, status);
      setOrders(current => current.map(item => item.id === order.id ? { ...item, status } : item));
      if (typeof window !== "undefined") window.dispatchEvent(new Event("usa-notifications-change"));
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update this order."); }
    finally { setBusyId(null); }
  }
  async function removeOrder(order: OrderRecord) {
    if (!window.confirm("Delete order #" + order.id.slice(0, 8) + "? This cannot be undone.")) return;
    setBusyId(order.id); setError("");
    try { await deleteOrderRecord(order.id); setOrders(current => current.filter(item => item.id !== order.id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete this order."); }
    finally { setBusyId(null); }
  }

  return <section data-component-id="SA-ORDERS-LIST" className="space-y-4">
    <div>
      <h2 className="font-serif text-3xl">Orders</h2>
      <p className="mt-1 text-sm text-color_5">{orders.length} total orders</p>
    </div>
    <DashboardCategoryTabs
      items={categories}
      value={filter}
      onChange={(value) => setFilter(value as OrderFilter)}
      ariaLabel="Filter orders by status"
    />
    {error && <CheckoutNotice tone="warning"><span role="alert">{error}</span></CheckoutNotice>}
    {visibleOrders.length ? <div className="space-y-3">{visibleOrders.map(order => <OrderAdminCard key={order.id} order={order} busy={busyId === order.id} expanded={expandedId === order.id} onStatusChange={status => changeStatus(order, status)} onToggleExpanded={() => setExpandedId(current => current === order.id ? null : order.id)} onDelete={() => void removeOrder(order)} />)}</div> : <EmptyState title="No orders in this view" description="Try another status or check back when new orders arrive." />}
  </section>;
}
