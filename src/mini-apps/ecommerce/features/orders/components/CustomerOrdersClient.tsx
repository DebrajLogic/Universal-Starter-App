"use client";

import { useState } from "react";
import type { OrderRecord } from "../orders.types";
import type { Review } from "../../../shared/types";
import { EmptyState } from "../../../shared/components/EmptyState";
import { CustomerOrderCard } from "./CustomerOrderCard";

export function CustomerOrdersClient({
  orders,
  initialReviews,
  userId,
  customerName,
}: {
  orders: OrderRecord[];
  initialReviews: Review[];
  userId: string;
  customerName: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviews, setReviews] = useState(initialReviews);

  if (!orders.length) {
    return <EmptyState title="No orders yet" description="Your next favourite is waiting." />;
  }

  return (
    <div className="max-h-[min(72vh,760px)] space-y-3 overflow-y-auto overscroll-contain rounded-2xl bg-color_2 p-4 sm:p-6">
      {orders.map(order => (
        <CustomerOrderCard
          key={order.id}
          order={order}
          reviews={reviews}
          userId={userId}
          customerName={customerName}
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
