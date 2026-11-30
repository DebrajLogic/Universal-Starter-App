"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Star, Trash2 } from "lucide-react";
import { updateReview, setReviewVisibility, deleteReview } from "@/mini-apps/ecommerce/features/reviews/reviews.actions";
import { notify } from "@/shared/plugins/toast/ToastPlugin";

type LabReview = {
  id: string;
  customerName: string;
  productName: string;
  productImage: string;
  productImages: string[];
  rating: number;
  body: string;
  visible: boolean;
  createdAt: string;
};

function dateLabel(value: string) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  }).format(date);
}

export function DashboardLabReviewsManager({ initialReviews, visibilityFilter = "all" }: { initialReviews: LabReview[]; visibilityFilter?: "all" | "visible" | "hidden" }) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [body, setBody] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [starFilter, setStarFilter] = useState("all");
  const filteredReviews = reviews.filter((review) => (visibilityFilter === "all" || (visibilityFilter === "visible" ? review.visible : !review.visible)) && (starFilter === "all" || review.rating === Number(starFilter)));

  function startEdit(review: LabReview) {
    setEditingId(review.id);
    setRating(String(review.rating));
    setBody(review.body);
    setError("");
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId) return;
    setBusyId(editingId);
    setError("");
    try {
      const nextRating = Number(rating);
      if (!Number.isInteger(nextRating) || nextRating < 1 || nextRating > 5 || !body.trim()) {
        throw new Error("Choose a rating from 1 to 5 and enter review text.");
      }
      await updateReview(editingId, { rating: nextRating, body: body.trim() });
      setReviews((current) => current.map((item) => item.id === editingId
        ? { ...item, rating: nextRating, body: body.trim() } : item));
      setEditingId(null);
      notify.success("Review updated.");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not update this review.";
      setError(message);
      notify.error(message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleVisibility(review: LabReview) {
    setBusyId(review.id);
    setError("");
    try {
      await setReviewVisibility(review.id, !review.visible);
      setReviews((current) => current.map((item) => item.id === review.id ? { ...item, visible: !item.visible } : item));
      notify.success(review.visible ? "Review hidden." : "Review is now visible.");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not update review visibility.";
      setError(message);
      notify.error(message);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(review: LabReview) {
    if (!window.confirm("Delete this review? This cannot be undone.")) return;
    setBusyId(review.id);
    setError("");
    try {
      await deleteReview(review.id);
      setReviews((current) => current.filter((item) => item.id !== review.id));
      notify.success("Review deleted.");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not delete this review.";
      setError(message);
      notify.error(message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">{visibilityFilter === "visible" ? "Visible reviews" : visibilityFilter === "hidden" ? "Hidden reviews" : "Customer reviews"}</h2>
        <p className="mt-1 text-sm text-color_5">Manage customer feedback from your store.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2"><label htmlFor="review-star-filter" className="text-xs font-semibold text-color_5">Star rating</label><select id="review-star-filter" value={starFilter} onChange={event => setStarFilter(event.target.value)} className="rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-xs"><option value="all">All ratings</option>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} stars</option>)}</select></div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600">{error}</p>}
      {filteredReviews.length ? (
        <div className="overflow-hidden rounded-2xl border border-color_3 bg-color_2">
          {filteredReviews.map((review) => (
            <article key={review.id} className="border-b border-color_3 p-4 last:border-b-0 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex shrink-0 items-center -space-x-2">
                    {(review.productImages.length ? review.productImages : review.productImage ? [review.productImage] : []).slice(0, 3).map((image, index) => <div key={image + index} className="h-10 w-10 overflow-hidden rounded-lg border-2 border-color_2 bg-color_3"><img src={image} alt={review.productName + " image " + (index + 1)} className="h-full w-full object-cover" /></div>)}
                    {review.productImages.length > 3 && <span className="ml-2 text-[10px] font-semibold text-color_5">+{review.productImages.length - 3}</span>}
                    {!review.productImages.length && !review.productImage && <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-color_3 bg-color_3 text-xs font-bold text-color_5">{review.productName.slice(0, 1)}</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{review.customerName}</p>
                      <span className={"rounded-full px-2 py-0.5 text-[10px] font-semibold " + (review.visible ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{review.visible ? "Visible" : "Hidden"}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-color_5">{review.productName} · {dateLabel(review.createdAt)}</p>
                    <div className="mt-2 flex items-center gap-1 text-amber-500">
                      {Array.from({ length: 5 }, (_, index) => <Star key={index} size={12} fill={index < review.rating ? "currentColor" : "none"} />)}
                      <span className="ml-1 text-[11px] font-semibold">{review.rating}/5</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-color_5">{review.body}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 lg:pl-3">
                  <button type="button" onClick={() => startEdit(review)} disabled={!!busyId} aria-label="Edit review" title="Edit review" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-color_3 text-color_5 transition hover:border-color_6 hover:text-color_4 disabled:opacity-50"><Pencil size={14}/></button>
                  <button type="button" onClick={() => void toggleVisibility(review)} disabled={!!busyId} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold transition hover:bg-color_1 disabled:opacity-50">{busyId === review.id ? "Saving…" : review.visible ? "Hide" : "Show"}</button>
                  <button type="button" onClick={() => void remove(review)} disabled={!!busyId} aria-label="Delete review" title="Delete review" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/5 text-red-600 transition hover:bg-red-500/10 disabled:opacity-50">{busyId === review.id ? <span className="text-[10px]">…</span> : <Trash2 size={14}/>}</button>
                </div>
              </div>
              {editingId === review.id && (
                <form onSubmit={saveEdit} className="mt-4 space-y-3 border-t border-color_3 pt-4">
                  <div className="grid gap-3 sm:grid-cols-[120px_minmax(0,1fr)]">
                    <label className="block text-xs font-semibold">Rating
                      <select value={rating} onChange={(event) => setRating(event.target.value)} className="mt-1 block w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm">
                        {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold">Review
                      <textarea rows={3} maxLength={1000} value={body} onChange={(event) => setBody(event.target.value)} className="mt-1 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm font-normal" />
                    </label>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingId(null)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Cancel</button>
                    <button type="submit" disabled={!!busyId} className="rounded-lg bg-color_6 px-4 py-2 text-xs font-semibold text-white">{busyId === review.id ? "Saving…" : "Save review"}</button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      ) : <div className="rounded-xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">No customer reviews found.</div>}
    </section>
  );
}
