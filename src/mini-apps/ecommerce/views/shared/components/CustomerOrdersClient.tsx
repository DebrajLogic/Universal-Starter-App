"use client";

import { useState } from "react";
import type { OrderRecord } from "../../../shared/types";
import type { Review } from "../../../shared/types";
import { EmptyState } from "../../../shared/components/EmptyState";
import { CustomerOrderCard } from "./CustomerOrderCard";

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

  if (!orders.length) {
    return <EmptyState title="No orders in this category" description="Choose another status from the dashboard tabs to see more orders." />;
  }

  return (
    <div className="space-y-3">
      {orders.map(order => (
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
  );
}
