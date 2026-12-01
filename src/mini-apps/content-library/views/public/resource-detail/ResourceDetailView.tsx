"use client";

// =============================================================================
// RESOURCE DETAIL VIEW (Give every resource a useful place to land)
// =============================================================================
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Clock3, Star, NotebookPen } from "lucide-react";
import type { AuthUser } from "@/MainApp/server";
import type { LibraryResource } from "../../../features/content/content.types";
import type { LibraryReview } from "../../../features/reviews/review.queries";
import { createReview } from "../../../features/reviews/review.actions";
import { saveResourceNote } from "../../../features/notes/note.actions";
import { BookmarkButton } from "../../../shared/components/BookmarkButton";

export function ResourceDetailView({
  resource,
  user,
  isSaved,
  reviews,
  ownNote,
  hasReviewed,
}: {
  resource: LibraryResource;
  user: AuthUser | null;
  isSaved: boolean;
  reviews: LibraryReview[];
  ownNote: string;
  hasReviewed: boolean;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [note, setNote] = useState(ownNote);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Save the reader's review and show a clear result on this page.
  async function submitReview() {
    setBusy(true);
    setMessage("");
    try {
      await createReview({ contentId: resource.id, rating, comment });
      setComment("");
      setMessage("Your review is live. Thanks for sharing.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your review.");
    } finally {
      setBusy(false);
    }
  }

  // Keep private notes attached to this resource for the signed-in reader.
  async function submitNote() {
    setBusy(true);
    setMessage("");
    try {
      await saveResourceNote(resource.id, note);
      setMessage("Your private note is saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your note.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-inspector-name="INDEX-RESOURCE-DETAIL-VIEW" data-component="ResourceDetailView" className="mx-auto max-w-5xl">
      <Link href="/content_library/explore" className="inline-flex items-center gap-2 text-sm font-semibold text-color_5 hover:text-color_4">
        <ArrowLeft size={16} /> Back to explore
      </Link>
      <article className="mt-6 overflow-hidden rounded-3xl border border-color_3 bg-color_2">
        <div className="relative flex min-h-52 items-end overflow-hidden bg-gradient-to-br from-indigo-500/25 via-violet-500/10 to-color_3 p-7 sm:min-h-72 sm:p-10">
          {resource.thumbnail && <img src={resource.thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="relative max-w-3xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
              {resource.categoryName || resource.type}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">{resource.title}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">{resource.description}</p>
          </div>
        </div>
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-color_5">
              <span className="inline-flex items-center gap-1.5"><Clock3 size={14} /> {resource.readTime} min read</span>
              <span>By {resource.authorName || "Index editors"}</span>
              <span>{resource.type}</span>
            </div>
            <div className="prose prose-invert mt-7 max-w-none whitespace-pre-wrap text-sm leading-7 text-color_4">
              {resource.body || resource.description || "This resource is ready to explore."}
            </div>
            {resource.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {resource.tags.map((tag) => <span key={tag} className="rounded-full border border-color_3 px-3 py-1.5 text-xs text-color_5">#{tag}</span>)}
              </div>
            )}
          </div>
          <aside className="h-fit rounded-2xl border border-color_3 bg-color_1 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-color_5">Keep this resource</p>
            <div className="mt-4">
              {user ? <BookmarkButton contentId={resource.id} isSaved={isSaved} /> : (
                <Link href="/login?next=%2Fcontent_library%2Fmy-library" className="inline-flex rounded-full border border-color_3 px-4 py-2 text-sm font-semibold hover:bg-color_3">Sign in to save</Link>
              )}
            </div>
            {resource.url && (
              <a href={resource.url} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-color_6 px-4 py-3 text-sm font-semibold text-white hover:opacity-90">
                Open original <ExternalLink size={15} />
              </a>
            )}
            <div className="mt-5 border-t border-color_3 pt-4 text-xs leading-5 text-color_5">
              Save it for later, or add a private note to remember what matters.
            </div>
          </aside>
        </div>
      </article>

      {user && (
        <section className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-7">
          <div className="flex items-center gap-2"><NotebookPen size={18} className="text-color_6" /><h2 className="text-lg font-semibold">My private note</h2></div>
          <p className="mt-1 text-sm text-color_5">Only you can see this note.</p>
          <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={4} maxLength={5000} placeholder="What do you want to remember?" className="mt-4 w-full rounded-xl border border-color_3 bg-color_1 p-4 text-sm outline-none focus:border-color_6" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-color_5">{note.length}/5000 characters</span>
            <button type="button" onClick={() => void submitNote()} disabled={busy} className="rounded-full bg-color_6 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Save note</button>
          </div>
        </section>
      )}

      <section className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-[0.15em] text-color_6">Reader feedback</p><h2 className="mt-1 text-xl font-semibold">What people think</h2></div>
          <span className="text-sm text-color_5">{reviews.length} reviews</span>
        </div>
        {reviews.length ? (
          <div className="mt-5 space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="border-t border-color_3 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{review.userName}</p>
                  <span className="flex items-center gap-1 text-xs text-amber-500"><Star size={13} fill="currentColor" /> {review.rating}/5</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-color_5">{review.comment}</p>
              </div>
            ))}
          </div>
        ) : <p className="mt-5 text-sm text-color_5">No reviews yet. Be the first to share a thought.</p>}
        {user && !hasReviewed && (
          <div className="mt-6 border-t border-color_3 pt-5">
            <h3 className="font-semibold">Add your review</h3>
            <div className="mt-3 flex gap-2" aria-label="Choose a rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button key={value} type="button" onClick={() => setRating(value)} aria-label={value + " stars"} className={value <= rating ? "text-amber-500" : "text-color_5"}>
                  <Star size={21} fill={value <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={3} maxLength={1000} placeholder="What made this resource useful?" className="mt-3 w-full rounded-xl border border-color_3 bg-color_1 p-4 text-sm outline-none focus:border-color_6" />
            <button type="button" onClick={() => void submitReview()} disabled={busy || comment.trim().length < 3} className="mt-3 rounded-full bg-color_6 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Post review</button>
          </div>
        )}
        {!user && <Link href={"/login?next=%2Fcontent_library%2Fresource%2F" + resource.id} className="mt-5 inline-flex rounded-full border border-color_3 px-4 py-2.5 text-sm font-semibold hover:bg-color_3">Sign in to leave a review</Link>}
        {message && <p role="status" className="mt-4 rounded-xl border border-color_3 bg-color_1 p-3 text-sm text-color_5">{message}</p>}
      </section>
    </div>
  );
}
