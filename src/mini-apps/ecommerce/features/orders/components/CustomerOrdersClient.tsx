"use client";

import { useState } from "react";
import type { OrderRecord } from "../orders.types";
import type { Review } from "../../../shared/types";
import { EmptyState } from "../../../shared/components/EmptyState";
import { CustomerOrderCard } from "./CustomerOrderCard";
import { DashboardCategoryTabs } from "@/MainApp/shared/components/DashboardCategoryTabs";

type OrderFilter = "all" | "active" | "completed";

const ORDER_CATEGORIES: Array<{ id: OrderFilter; label: string }> = [
  { id: "all", label: "All orders" },
  { id: "active", label: "In progress" },
  { id: "completed", label: "Completed" },
];

export function CustomerOrdersClient({
  orders,
  initialReviews,
  userId,
  customerName,
  compactRows = false,
}: {
  orders: OrderRecord[];
  initialReviews: Review[];
  userId: string;
  customerName: string;
  compactRows?: boolean;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviews, setReviews] = useState(initialReviews);
  const [filter, setFilter] = useState<OrderFilter>("all");

  const categories = ORDER_CATEGORIES.map((category) => ({
    ...category,
    count: category.id === "all" ? orders.length : category.id === "active" ? orders.filter(order => ["placed", "processing", "shipped"].includes(order.status)).length : orders.filter(order => order.status === "delivered").length,
  }));
  const visibleOrders = orders.filter((order) => {
    if (filter === "active") return ["placed", "processing", "shipped"].includes(order.status);
    if (filter === "completed") return order.status === "delivered";
    return true;
  });

  if (!orders.length) {
    return <EmptyState title="No orders yet" description="Your next favourite is waiting." />;
  }

  return (
    <div className="space-y-4">
      <DashboardCategoryTabs
        items={categories}
        value={filter}
        onChange={(value) => setFilter(value as OrderFilter)}
        ariaLabel="Filter your orders by status"
      />
      {visibleOrders.length ? (
        <div className="space-y-3">
          {visibleOrders.map(order => (
            <CustomerOrderCard
              key={order.id}
              order={order}
              reviews={reviews}
              userId={userId}
              customerName={customerName}
              compactRows={compactRows}
              expanded={expandedId === order.id}
              onToggle={() => setExpandedId(current => current === order.id ? null : order.id)}
              onReviewSaved={review => setReviews(current => {
                const exists = current.some(item => item.id === review.id);
                return exists
                  ? current.map(item => item.id === review.id ? review : item)
                  : [review, ...current];
              })}
            />
          ))}
        </div>
      ) : (
        <EmptyState title="No orders in this category" description="Choose another status to see more orders." />
      )}
    </div>
  );
}
