"use client";

import { Fragment, useState, type FormEvent } from "react";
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

export function DashboardLabReviewsManager({ initialReviews, visibilityFilter = "all" }: { initialReviews: LabReview[]; visibilityFilter?: "all" | "visible" | "hidden" }) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rating, setRating] = useState("5");
  const [body, setBody] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const filteredReviews = reviews.filter((review) => visibilityFilter === "all" || (visibilityFilter === "visible" ? review.visible : !review.visible));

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
        <h2 className="text-lg font-bold">{visibilityFilter === "visible" ? "Visible reviews" : visibilityFilter === "hidden" ? "Hidden reviews" : "Customer reviews"}</h2>
        <p className="mt-1 text-sm text-color_5">The same clean product-row layout, with review controls on each row.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600">{error}</p>}
      {filteredReviews.length ? (
        <div className="overflow-x-auto rounded-xl border border-color_3">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="bg-color_2 text-[10px] uppercase tracking-wide text-color_5"><tr>
              <th className="px-3 py-3">Product</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Rating</th><th className="px-3 py-3">Review</th><th className="px-3 py-3">Visibility</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Actions</th>
            </tr></thead>
            <tbody>{filteredReviews.map((review) => (
              <Fragment key={review.id}>
                <tr key={review.id} className="border-t border-color_3">
                  <td className="px-3 py-3"><div className="flex items-center gap-2 font-semibold"><div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_3">{review.productImage ? <img src={review.productImage} alt={review.productName} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs font-bold text-color_5">{review.productName.slice(0, 1)}</span>}</div><span>{review.productName}</span></div></td>
                  <td className="px-3 py-3 text-color_5">{review.customerName}</td>
                  <td className="px-3 py-3"><span className="inline-flex items-center gap-1 font-semibold text-amber-500"><Star size={12} fill="currentColor" />{review.rating}/5</span></td>
                  <td className="max-w-[280px] px-3 py-3 text-color_5"><p className="line-clamp-2">{review.body}</p></td>
                  <td className="px-3 py-3"><span className={"rounded-full px-2 py-1 text-[10px] font-semibold " + (review.visible ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{review.visible ? "Visible" : "Hidden"}</span></td>
                  <td className="px-3 py-3 whitespace-nowrap text-color_5">{dateLabel(review.createdAt)}</td>
                  <td className="px-3 py-3"><div className="flex items-center gap-2"><button type="button" onClick={() => startEdit(review)} disabled={!!busyId} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Edit</button><button type="button" onClick={() => void toggleVisibility(review)} disabled={!!busyId} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{busyId === review.id ? "Saving…" : review.visible ? "Hide" : "Show"}</button><button type="button" onClick={() => void remove(review)} disabled={!!busyId} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600">{busyId === review.id ? "Working…" : "Delete"}</button></div></td>
                </tr>
                {editingId === review.id && <tr key={review.id + "-edit"} className="border-t border-color_3 bg-color_1"><td colSpan={7} className="p-4">
                  <form onSubmit={saveEdit} className="grid gap-3 sm:grid-cols-[140px_minmax(0,1fr)_auto] sm:items-end">
                    <label className="block text-xs font-semibold">Rating<select value={rating} onChange={(event) => setRating(event.target.value)} className="mt-1 block w-full rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-sm">{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select></label>
                    <label className="block text-xs font-semibold">Review<textarea rows={2} maxLength={1000} value={body} onChange={(event) => setBody(event.target.value)} className="mt-1 w-full rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-sm font-normal" /></label>
                    <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditingId(null)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Cancel</button><button type="submit" disabled={!!busyId} className="rounded-lg bg-color_6 px-4 py-2 text-xs font-semibold text-white">{busyId === review.id ? "Saving…" : "Save review"}</button></div>
                  </form>
                </td></tr>}
              </Fragment>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="rounded-xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">No customer reviews found.</div>}
    </section>
  );
}
