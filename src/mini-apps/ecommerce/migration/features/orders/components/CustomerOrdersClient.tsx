"use client";
import { useState } from "react";
import type { OrderRecord } from "../orders.types";
import { EmptyState } from "../../../shared/components/EmptyState";
import { CustomerOrderCard } from "./CustomerOrderCard";

export function CustomerOrdersClient({ orders }: { orders: OrderRecord[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  if (!orders.length) return <EmptyState title="No orders yet" description="Your next favourite is waiting." />;
  return <div className="space-y-3">
    {orders.map(order => <CustomerOrderCard key={order.id} order={order} expanded={expandedId === order.id} onToggle={() => setExpandedId(current => current === order.id ? null : order.id)} />)}
  </div>;
}
