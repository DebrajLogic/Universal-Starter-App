"use client";

// =============================================================================
// REVIEW MANAGER (Keep public feedback respectful and useful)
// =============================================================================
import { useState } from "react";
import { Eye, EyeOff, Star, Trash2 } from "lucide-react";
import type { LibraryReview } from "../../../features/reviews/review.queries";
import { deleteReview, moderateReview } from "../../../features/reviews/review.actions";

export function ReviewManagerView({
  reviews,
  resourceTitles,
}: {
  reviews: LibraryReview[];
  resourceTitles: Record<string, string>;
}) {
  const [busyId, setBusyId] = useState("");

  // Change public visibility without deleting the reader's feedback.
  async function changeVisibility(review: LibraryReview) {
    setBusyId(review.id);
    try {
      await moderateReview(review.id, !review.isVisible);
    } finally {
      setBusyId("");
    }
  }

  // Remove feedback only when an admin confirms the choice.
  async function removeReview(id: string) {
    if (!window.confirm("Delete this review? This cannot be undone.")) return;
    setBusyId(id);
    try {
      await deleteReview(id);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div data-inspector-name="INDEX-ADMIN-REVIEW-MANAGER" data-component="ReviewManagerView">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Studio / Community</p>
      <h1 className="mt-2 text-3xl font-semibold">Reader reviews</h1>
      <p className="mt-2 text-sm text-color_5">Keep the feedback that helps people make better choices.</p>
      <div className="mt-7 space-y-3">
        {reviews.map((review) => (
          <article key={review.id} className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="font-semibold">{review.userName}</p><p className="mt-1 text-xs text-color_5">{resourceTitles[review.contentId] || "Older library review"}</p></div>
              <div className="flex items-center gap-1 text-amber-500"><Star size={14} fill="currentColor" /><span className="text-sm font-semibold">{review.rating}/5</span></div>
            </div>
            <p className="mt-4 text-sm leading-6 text-color_5">{review.comment}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-color_3 pt-4">
              <span className={review.isVisible ? "rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500" : "rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-500"}>{review.isVisible ? "Visible to readers" : "Hidden from readers"}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => void changeVisibility(review)} disabled={busyId === review.id} className="inline-flex items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_3 disabled:opacity-50">{review.isVisible ? <EyeOff size={14} /> : <Eye size={14} />}{review.isVisible ? "Hide" : "Show"}</button>
                <button type="button" onClick={() => void removeReview(review.id)} disabled={busyId === review.id} aria-label="Delete review" className="rounded-lg border border-color_3 p-2 text-color_5 hover:text-red-500 disabled:opacity-50"><Trash2 size={14} /></button>
              </div>
            </div>
          </article>
        ))}
        {!reviews.length && <div className="rounded-2xl border border-dashed border-color_3 p-12 text-center text-sm text-color_5">No reviews yet. Reader feedback will appear here.</div>}
      </div>
    </div>
  );
}
