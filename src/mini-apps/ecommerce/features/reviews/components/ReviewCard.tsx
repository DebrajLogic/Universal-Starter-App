// Review item shared by public product details and admin review lists.
import type { ReactNode } from "react";
import type { Product, Review } from "../../../shared/types";
import { formatReviewDate } from "../../../shared/lib/formatters";
import { ProductArt } from "../../../shared/components/ProductArt";
import { StarRating } from "./StarRating";

export function ReviewCard({
  review,
  product,
  footer,
}: {
  review: Review;
  product?: Product | null;
  footer?: ReactNode;
}) {
  return (
    <article className="flex flex-wrap items-start justify-between gap-4 border-b border-color_3 p-5">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-color_3">
          <ProductArt product={product} square />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{product?.name || "Deleted product"}</p>
          <p className="mt-1 text-xs text-color_5">
            {review.customer_name} · {formatReviewDate(review.created_at)}
            {review.verified_purchase ? " · Verified purchase" : ""}
          </p>
          <div className="mt-2">
            <StarRating rating={review.rating} />
          </div>
          {review.body && <p className="mt-2 whitespace-pre-wrap text-sm text-color_5">{review.body}</p>}
        </div>
      </div>
      {footer && <div className="shrink-0">{footer}</div>}
    </article>
  );
}
