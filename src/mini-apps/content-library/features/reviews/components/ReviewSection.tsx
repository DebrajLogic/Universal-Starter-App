'use client';

import { useState, useTransition } from "react";
import { ActionButton } from "@/MainApp/ui/ActionButton";
import Link from "next/link";
import type { AuthUser } from "@/MainApp/server";
import type { LibraryReview } from "../review.types";
import { createLibraryReview, deleteLibraryReview, updateLibraryReview } from "../review.actions";

export function ReviewSection({ user, reviews }: { user: AuthUser | null; reviews: LibraryReview[] }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingRating, setEditingRating] = useState(5);
  const [editingComment, setEditingComment] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isAdmin = user?.role === "admin";

  function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPendingAction("create");
    startTransition(async () => {
      try {
        await createLibraryReview({ rating, comment });
        setRating(5);
        setComment("");
        setNotice("Your review has been added.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not save your review.");
      } finally {
        setPendingAction(null);
      }
    });
  }

  function saveEdit(id: string) {
    setError("");
    setNotice("");
    setPendingAction("edit:" + id);
    startTransition(async () => {
      try {
        await updateLibraryReview(id, { rating: editingRating, comment: editingComment });
        setEditingId(null);
        setNotice("Your changes have been saved.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not update this review.");
      } finally {
        setPendingAction(null);
      }
    });
  }

  function removeReview(id: string) {
    if (!window.confirm("Delete this review? This cannot be undone.")) return;
    setError("");
    setNotice("");
    setPendingAction("delete:" + id);
    startTransition(async () => {
      try {
        await deleteLibraryReview(id);
        setNotice("Review deleted.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not delete this review.");
      } finally {
        setPendingAction(null);
      }
    });
  }

  return (
    <section className="mt-14 border-t border-color_3 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Community feedback</p>
          <h2 className="mt-2 text-2xl font-bold">Reviews from readers</h2>
          <p className="mt-2 text-sm text-color_5">Share what you think about the Content Library.</p>
        </div>
        <span className="text-sm text-color_5">{reviews.length} {reviews.length === 1 ? "review" : "reviews"}</span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <div className="space-y-3">
          {reviews.length ? reviews.map((review) => {
            const canManage = Boolean(user && (user.id === review.userId || isAdmin));
            const editing = editingId === review.id;
            return (
              <article key={review.id} className="rounded-xl border border-color_3 bg-color_2 p-4">
                {editing ? (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold">Your rating
                      <select value={editingRating} onChange={(event) => setEditingRating(Number(event.target.value))} className="mt-1.5 block w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm">
                        {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                      </select>
                    </label>
                    <textarea value={editingComment} onChange={(event) => setEditingComment(event.target.value)} rows={4} maxLength={1000} className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm" />
                    <div className="flex gap-2">
                      <ActionButton type="button" isLoading={pending && pendingAction === "edit:" + review.id} disabled={pending} loadingText="Saving..." onClick={() => saveEdit(review.id)} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Save changes</ActionButton>
                      <button type="button" disabled={pending} onClick={() => setEditingId(null)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">{review.userName}</p>
                        <p className="mt-1 text-xs text-color_5">{new Date(review.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-amber-600" aria-label={review.rating + " out of 5 stars"}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-color_4">{review.comment}</p>
                    {canManage && <div className="mt-4 flex gap-2 border-t border-color_3 pt-3">
                      <button type="button" disabled={pending} onClick={() => { setEditingId(review.id); setEditingRating(review.rating); setEditingComment(review.comment); }} className="text-xs font-semibold text-color_6 hover:underline">Edit</button>
                      <ActionButton type="button" isLoading={pending && pendingAction === "delete:" + review.id} disabled={pending} loadingText="Deleting..." onClick={() => removeReview(review.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline">Delete</ActionButton>
                    </div>}
                  </>
                )}
              </article>
            );
          }) : <p className="rounded-xl border border-dashed border-color_3 p-5 text-sm text-color_5">No reviews yet. Be the first to share your thoughts.</p>}
        </div>

        <aside className="h-fit rounded-xl border border-color_3 bg-color_2 p-5">
          <h3 className="text-base font-semibold">{user ? "Add your review" : "Want to leave a review?"}</h3>
          {user ? (
            <form onSubmit={submitReview} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold">Your rating
                <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="mt-1.5 block w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm">
                  {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold">Your review
                <textarea value={comment} onChange={(event) => setComment(event.target.value)} required minLength={3} maxLength={1000} rows={5} placeholder="What do you think of the library?" className="mt-1.5 block w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm text-color_4 outline-none focus:border-color_6" />
              </label>
              <ActionButton type="submit" isLoading={pending && pendingAction === "create"} disabled={comment.trim().length < 3 || pending} loadingText="Saving..." disabled={comment.trim().length < 3} className="w-full rounded-lg bg-color_6 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">Post review</ActionButton>
            </form>
          ) : (
            <div className="mt-3">
              <p className="text-sm leading-6 text-color_5">Sign in to share a rating and help improve the library.</p>
              <Link href="/login?next=%2Fcontent_library" className="mt-4 inline-flex rounded-lg bg-color_6 px-4 py-2.5 text-sm font-semibold text-white">Sign in to review</Link>
            </div>
          )}
          {error && <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-600">{error}</p>}
          {notice && <p role="status" className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-700">{notice}</p>}
        </aside>
      </div>
    </section>
  );
}
