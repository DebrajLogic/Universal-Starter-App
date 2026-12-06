"use client";

import { useMemo, useState } from "react";
import type { Product, Review } from "../../../shared/types";
import { setReviewVisibility } from "../reviews.actions";
import { ReviewListPanel } from "./ReviewListPanel";
import { CheckoutNotice } from "../../../shared/components/CheckoutNotice";
import { DashboardCategoryTabs } from "@/MainApp/shared/components/DashboardCategoryTabs";

type ReviewFilter = "all" | "visible" | "hidden";

export function AdminReviewsClient({ initialReviews, products }: { initialReviews: Review[]; products: Product[] }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const productsById = Object.fromEntries(products.map(product => [product.id, product]));

  const categories = useMemo(() => [
    { id: "all", label: "All reviews", count: reviews.length },
    { id: "visible", label: "Visible", count: reviews.filter(review => review.visible !== false).length },
    { id: "hidden", label: "Hidden", count: reviews.filter(review => review.visible === false).length },
  ], [reviews]);

  const visibleReviews = reviews.filter((review) => {
    if (filter === "visible") return review.visible !== false;
    if (filter === "hidden") return review.visible === false;
    return true;
  });

  async function toggleVisibility(review: Review) {
    const visible = review.visible === false;
    setBusyId(review.id);
    setError("");
    try {
      await setReviewVisibility(review.id, visible);
      setReviews(current => current.map(item => item.id === review.id ? { ...item, visible } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this review.");
    } finally {
      setBusyId(null);
    }
  }

  return <section data-component-id="SA-REVIEWS-LIST" className="space-y-5">
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Customer feedback</p>
      <h2 className="mt-2 font-serif text-3xl">Reviews</h2>
      <p className="mt-2 text-sm text-color_5">Show or hide customer reviews in your store.</p>
    </div>
    <DashboardCategoryTabs
      items={categories}
      value={filter}
      onChange={(value) => setFilter(value as ReviewFilter)}
      ariaLabel="Filter reviews by visibility"
    />
    {error && <CheckoutNotice tone="warning"><span role="alert">{error}</span></CheckoutNotice>}
    <ReviewListPanel reviews={visibleReviews} productsById={productsById} admin busyReviewId={busyId} onToggleVisibility={toggleVisibility} />
  </section>;
}
