import type { Product, Review } from "../../../shared/types";
import { EmptyState } from "../../../shared/components/EmptyState";
import { ReviewCard } from "./ReviewCard";
import { ReviewVisibilityButton } from "./ReviewVisibilityButton";

export function ReviewListPanel({
  reviews,
  productsById,
  admin = false,
  busyReviewId,
  onToggleVisibility,
}: {
  reviews: Review[];
  productsById: Record<string, Product>;
  admin?: boolean;
  busyReviewId?: string | null;
  onToggleVisibility?: (review: Review) => void;
}) {
  if (!reviews.length) return <EmptyState title="No reviews yet" description="Customer reviews will show here when they arrive." />;

  return <div className="overflow-hidden rounded-2xl border border-color_3">
    {reviews.map(review => <ReviewCard key={review.id} review={review} product={productsById[review.product_id]} footer={admin && onToggleVisibility ? <ReviewVisibilityButton visible={review.visible !== false} disabled={busyReviewId === review.id} onClick={() => onToggleVisibility(review)} /> : undefined} />)}
  </div>;
}
