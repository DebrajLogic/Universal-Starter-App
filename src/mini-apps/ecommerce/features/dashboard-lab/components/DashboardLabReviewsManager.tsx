"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { updateReview, setReviewVisibility, deleteReview } from "@/mini-apps/ecommerce/features/reviews/reviews.actions";

type LabReview = {
  id: string;
  customerName: string;
  productName: string;
  productImage: string;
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

export function DashboardLabReviewsManager({ initialReviews }: { initialReviews: LabReview[] }) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [body, setBody] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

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
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this review.");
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
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update review visibility.");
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
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this review.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">Customer reviews</h2>
        <p className="mt-1 text-sm text-color_5">The same clean product-row layout, with review controls on each row.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600">{error}</p>}
      {reviews.length ? (
        <div className="overflow-hidden rounded-xl border border-color_3">
          {reviews.map((review) => (
            <article key={review.id} className="flex flex-wrap items-center gap-3 border-b border-color_3 bg-color_2 p-4 last:border-0">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_3">
                {review.productImage ? <img src={review.productImage} alt={review.productName} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-sm font-bold text-color_5">{review.productName.slice(0, 1)}</span>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">{review.productName}</h3>
                  <span className={"rounded-full px-2 py-1 text-[10px] font-semibold " + (review.visible ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{review.visible ? "Visible" : "Hidden"}</span>
                </div>
                <p className="mt-1 text-xs text-color_5">{review.customerName} · {dateLabel(review.createdAt)}</p>
                <div className="mt-1 flex items-center gap-1 text-amber-500"><Star size={12} fill="currentColor" /><span className="text-xs font-bold">{review.rating}/5</span></div>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-color_5">{review.body}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => startEdit(review)} disabled={!!busyId} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Edit</button>
                <button type="button" onClick={() => void toggleVisibility(review)} disabled={!!busyId} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{busyId === review.id ? "Saving…" : review.visible ? "Hide" : "Show"}</button>
                <button type="button" onClick={() => void remove(review)} disabled={!!busyId} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600">{busyId === review.id ? "Working…" : "Delete"}</button>
              </div>
              {editingId === review.id && (
                <form onSubmit={saveEdit} className="w-full space-y-3 rounded-xl border border-color_3 bg-color_1 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-xs font-bold">Edit review</h4><button type="button" onClick={() => setEditingId(null)} className="text-xs text-color_5 underline">Cancel</button></div>
                  <label className="block text-xs font-semibold">Rating
                    <select value={rating} onChange={(event) => setRating(event.target.value)} className="mt-1 block rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-sm">
                      {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold">Review
                    <textarea rows={3} maxLength={1000} value={body} onChange={(event) => setBody(event.target.value)} className="mt-1 w-full rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-sm font-normal" />
                  </label>
                  <div className="flex justify-end"><button type="submit" disabled={!!busyId} className="rounded-lg bg-color_6 px-4 py-2 text-xs font-semibold text-white">{busyId === review.id ? "Saving…" : "Save review"}</button></div>
                </form>
              )}
            </article>
          ))}
        </div>
      ) : <div className="rounded-xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">No customer reviews found.</div>}
    </section>
  );
}
