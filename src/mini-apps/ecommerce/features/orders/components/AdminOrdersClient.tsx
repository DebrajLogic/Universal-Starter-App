"use client";
import { useState } from "react";
import type { OrderRecord, OrderStatus } from "../orders.types";
import { updateOrderStatus, deleteOrderRecord } from "../orders.actions";
import { EmptyState } from "../../../shared/components/EmptyState";
import { OrderAdminCard } from "./OrderAdminCard";
import { OrderStatusFilter } from "./OrderStatusFilter";
import { CheckoutNotice } from "../../checkout/components/CheckoutNotice";

export function AdminOrdersClient({ initialOrders }: { initialOrders: OrderRecord[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const visibleOrders = orders.filter(order => filter === "all" || order.status === filter);

  async function changeStatus(order: OrderRecord, status: OrderStatus) {
    setBusyId(order.id); setError("");
    try { await updateOrderStatus(order.id, status); setOrders(current => current.map(item => item.id === order.id ? { ...item, status } : item)); }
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

  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-serif text-3xl">Orders</h2><p className="mt-1 text-sm text-color_5">{orders.length} total orders</p></div><OrderStatusFilter value={filter} onChange={setFilter} /></div>
    {error && <CheckoutNotice tone="warning"><span role="alert">{error}</span></CheckoutNotice>}
    {visibleOrders.length ? <div className="space-y-3">{visibleOrders.map(order => <OrderAdminCard key={order.id} order={order} busy={busyId === order.id} expanded={expandedId === order.id} onStatusChange={status => changeStatus(order, status)} onToggleExpanded={() => setExpandedId(current => current === order.id ? null : order.id)} onDelete={() => void removeOrder(order)} />)}</div> : <EmptyState title="No orders in this view" description="Try another status filter or check back when new orders arrive." />}
  </section>;
}
