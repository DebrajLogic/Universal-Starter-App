"use client";
import { useState } from "react";
import type { Product, Review } from "../../../shared/types";
import { setReviewVisibility } from "../reviews.actions";
import { ReviewListPanel } from "./ReviewListPanel";
import { CheckoutNotice } from "../../checkout/components/CheckoutNotice";

export function AdminReviewsClient({ initialReviews, products }: { initialReviews: Review[]; products: Product[] }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const productsById = Object.fromEntries(products.map(product => [product.id, product]));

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

  return <section className="space-y-5 py-8">
    <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Customer feedback</p><h1 className="mt-2 font-serif text-4xl">Reviews</h1><p className="mt-2 text-sm text-color_5">Hide reviews that should not appear in the store.</p></div>
    {error && <CheckoutNotice tone="warning"><span role="alert">{error}</span></CheckoutNotice>}
    <ReviewListPanel reviews={reviews} productsById={productsById} admin busyReviewId={busyId} onToggleVisibility={toggleVisibility} />
  </section>;
}
