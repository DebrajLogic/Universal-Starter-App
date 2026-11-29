// Read-only star rating display shared by review lists and summaries.
import { Star } from "lucide-react";

export function StarRating({
  rating,
  size = 13,
}: {
  rating: number;
  size?: number;
}) {
  const safeRating = Number.isFinite(rating)
    ? Math.min(5, Math.max(0, Math.round(rating)))
    : 0;

  return (
    <span className="inline-flex items-center gap-1" aria-label={safeRating + " out of 5 stars"}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={size}
          aria-hidden="true"
          className={value <= safeRating ? "fill-amber-400 text-amber-500" : "text-color_5"}
        />
      ))}
    </span>
  );
}
