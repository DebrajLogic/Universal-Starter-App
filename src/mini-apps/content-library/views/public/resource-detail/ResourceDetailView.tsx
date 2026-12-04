"use client";

// =============================================================================
// RESOURCE DETAIL VIEW (Help readers learn, save, and return with ease)
// =============================================================================
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Clock3,
  Star,
  NotebookPen,
  Bookmark,
  BookOpen,
  CheckCircle2,
  List,
  Pencil,
} from "lucide-react";
import type { AuthUser } from "@/MainApp";
import type { LibraryResource } from "../../../shared/types/content.types";
import type { LibraryReview } from "../../../features/reviews/review.queries";
import type { LibraryBookmark } from "../../../features/bookmarks/bookmark.queries";
import { createReview } from "../../../features/reviews/review.actions";
import { saveResourceNote } from "../../../features/notes/note.actions";
import {
  saveBookmarkProgress,
  setBookmarkStatus,
  toggleBookmark,
} from "../../../features/bookmarks/bookmark.actions";
import { ResourceCard } from "../../../shared/components/ResourceCard";
import { getResourceHeadings } from "../../../shared/components/ResourceMarkdown";
import { ResourceContentSurface } from "../../../features/content-editor/components/ResourceContentSurface";

export function ResourceDetailView({
  resource,
  user,
  bookmarkStatus,
  initialProgressPercent,
  savedIds,
  resources,
  reviews,
  ownNote,
  hasReviewed,
  canEditResources,
}: {
  resource: LibraryResource;
  user: AuthUser | null;
  canEditResources: boolean;
  bookmarkStatus: LibraryBookmark["status"] | null;
  initialProgressPercent: number;
  savedIds: string[];
  resources: LibraryResource[];
  reviews: LibraryReview[];
  ownNote: string;
  hasReviewed: boolean;
}) {
  const router = useRouter();

  // Keep form values on this page until the reader saves them.
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [note, setNote] = useState(ownNote);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [readingStatus, setReadingStatus] = useState(bookmarkStatus);
  const [progressPercent, setProgressPercent] = useState(initialProgressPercent);
  const [readingMode, setReadingMode] = useState(false);
  const [textScale, setTextScale] = useState(100);
  const lastSavedProgress = useRef(initialProgressPercent);
  const articleBodyRef = useRef<HTMLDivElement>(null);

  // Build a short reading guide from the headings in the resource body.
  const headings = getResourceHeadings(resource.body);

  // Restore the reader close to the last saved position when the page opens.
  useEffect(() => {
    if (initialProgressPercent > 0 && initialProgressPercent < 100) {
      const restore = window.setTimeout(() => {
        const body = articleBodyRef.current;
        if (!body) return;
        const available = Math.max(0, body.offsetHeight - window.innerHeight);
        const bodyTop = body.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: bodyTop + available * initialProgressPercent / 100, behavior: "auto" });
      }, 250);
      return () => window.clearTimeout(restore);
    }
  }, [initialProgressPercent]);

  // Save only meaningful reading changes to avoid a database call on every scroll.
  useEffect(() => {
    if (!user) return;
    let frame = 0;
    const trackProgress = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const body = articleBodyRef.current;
        if (!body) return;
        const available = Math.max(0, body.offsetHeight - window.innerHeight);
        const bodyTop = body.getBoundingClientRect().top + window.scrollY;
        const relativeScroll = Math.max(0, window.scrollY - bodyTop);
        const next = available > 0 ? Math.min(100, Math.round(relativeScroll / available * 100)) : 100;
        setProgressPercent(next);
        if (Math.abs(next - lastSavedProgress.current) >= 5 || next === 100) {
          lastSavedProgress.current = next;
          void saveBookmarkProgress(resource.id, next).catch(() => undefined);
        }
      });
    };
    window.addEventListener("scroll", trackProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", trackProgress);
      window.cancelAnimationFrame(frame);
    };
  }, [resource.id, user]);

  // Find resources in the same topic or with matching tags.
  const relatedResources = resources
    .filter((item) =>
      item.id !== resource.id &&
      (
        (resource.categoryId && item.categoryId === resource.categoryId) ||
        item.tags.some((tag) => resource.tags.includes(tag))
      ),
    )
    .slice(0, 3);

  // Find the previous and next resources in the current library order.
  const resourceIndex = resources.findIndex((item) => item.id === resource.id);
  const previousResource = resourceIndex > 0
    ? resources[resourceIndex - 1]
    : null;
  const nextResource = resourceIndex >= 0
    ? resources[resourceIndex + 1] || null
    : null;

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
      setMessage(
        error instanceof Error ? error.message : "Could not save your review.",
      );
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
      setMessage(
        error instanceof Error ? error.message : "Could not save your note.",
      );
    } finally {
      setBusy(false);
    }
  }

  // Save a reading status so the homepage can bring this resource back.
  async function changeReadingStatus(status: LibraryBookmark["status"]) {
    setBusy(true);
    setMessage("");

    try {
      await setBookmarkStatus(resource.id, status);
      setReadingStatus(status);
      setMessage(
        status === "completed"
          ? "Marked as completed."
          : status === "reading"
            ? "Added to your reading list."
            : "Saved for later.",
      );
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not update your library.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      data-inspector-name="INDEX-RESOURCE-DETAIL-VIEW"
      data-component="ResourceDetailView"
      className="mx-auto max-w-6xl"
    >
      {/* ========================================================================= */}
      {/* BACK LINK (Give readers a clear way back to discovery)                    */}
      {/* ========================================================================= */}
      <Link
        href="/content_library/explore"
        className="inline-flex items-center gap-2 text-sm font-semibold text-color_5 hover:text-color_4"
      >
        <ArrowLeft size={16} /> Back to explore
      </Link>

      {/* ========================================================================= */}
      {/* RESOURCE HEADER (Show the value before the long-form content)              */}
      {/* ========================================================================= */}
      <article className="mt-6 overflow-hidden rounded-3xl border border-color_3 bg-color_2">
        <div className="relative flex min-h-52 items-end overflow-hidden bg-gradient-to-br from-indigo-500/25 via-violet-500/10 to-color_3 p-7 sm:min-h-72 sm:p-10">
          {resource.coverImage && (
            <img
              src={resource.coverImage}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="relative max-w-3xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
              {resource.categoryName || resource.type}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
              {resource.title}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
              {resource.description}
            </p>
            {canEditResources && (
              <Link
                href={"/content_library/admin/content/" + resource.id}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-black/35"
              >
                <Pencil size={15} /> Edit resource
              </Link>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* READING LAYOUT (Keep the content calm and easy to navigate)               */}
        {/* ========================================================================= */}
        <div className="h-1.5 w-full bg-color_3" aria-label={"Reading progress " + progressPercent + "%"}><div className="h-full bg-color_6 transition-all" style={{ width: progressPercent + "%" }} /></div>
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3 text-xs text-color_5">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={14} /> {resource.readTime} min read
              </span>
              <span>By {resource.authorName || "Index editors"}</span>
              <span>{resource.type}</span>
            </div>

            {headings.length > 0 && (
              <nav
                aria-label="On this page"
                className="mt-7 rounded-2xl border border-color_3 bg-color_1 p-5"
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <List size={16} className="text-color_6" />
                  On this page
                </div>
                <ul className="mt-3 space-y-2">
                  {headings.map((heading) => (
                    <li
                      key={heading.id}
                      className={heading.level === 1 ? "" : "pl-4"}
                    >
                      <a
                        href={"#" + heading.id}
                        className="text-sm text-color_5 hover:text-color_6"
                      >
                        {heading.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-color_3 bg-color_1 p-3">
              <span className="text-xs text-color_5">{progressPercent}% read</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setTextScale((size) => Math.max(85, size - 5))} className="rounded-lg border border-color_3 px-3 py-1.5 text-xs font-semibold" aria-label="Decrease text size">A−</button>
                <button type="button" onClick={() => setTextScale((size) => Math.min(130, size + 5))} className="rounded-lg border border-color_3 px-3 py-1.5 text-xs font-semibold" aria-label="Increase text size">A+</button>
                <button type="button" onClick={() => setReadingMode((value) => !value)} className="rounded-lg border border-color_3 px-3 py-1.5 text-xs font-semibold">{readingMode ? "Exit focus" : "Focus mode"}</button>
              </div>
            </div>
            <div ref={articleBodyRef} className={readingMode ? "mx-auto mt-7 max-w-2xl" : "mt-7"} style={{ fontSize: textScale + "%" }}>
              <ResourceContentSurface body={resource.body || resource.description || "This resource is ready to explore."} editable={false} />
            </div>

            {resource.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-2">
                {resource.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-color_3 px-3 py-1.5 text-xs text-color_5"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* READING TOOLS (Save the resource and keep a clear reading status)         */}
          {/* ========================================================================= */}
          <aside className="h-fit space-y-5 lg:sticky lg:top-6">
            <section className="rounded-2xl border border-color_3 bg-color_1 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-color_5">
                Your reading list
              </p>
              {user ? (
                <div className="mt-4 space-y-2">
                  {[
                    { value: "saved", label: "Save for later", icon: Bookmark },
                    { value: "reading", label: "In progress", icon: BookOpen },
                    { value: "completed", label: "Completed", icon: CheckCircle2 },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => void changeReadingStatus(
                        item.value as LibraryBookmark["status"],
                      )}
                      disabled={busy}
                      className={
                        readingStatus === item.value
                          ? "flex w-full items-center gap-2 rounded-xl border border-color_6 bg-color_6/10 px-3 py-2.5 text-left text-sm font-semibold text-color_6"
                          : "flex w-full items-center gap-2 rounded-xl border border-color_3 px-3 py-2.5 text-left text-sm font-medium text-color_5 hover:bg-color_3"
                      }
                    >
                      <item.icon size={16} />
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : (
                <Link
                  href={"/login?next=%2Fcontent_library%2Fresource%2F" + resource.id}
                  className="mt-4 inline-flex rounded-full border border-color_3 px-4 py-2 text-sm font-semibold hover:bg-color_3"
                >
                  Sign in to save
                </Link>
              )}
              {resource.url && (
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 flex items-center justify-center gap-2 rounded-full bg-color_6 px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
                >
                  Open original <ExternalLink size={15} />
                </a>
              )}
              <p className="mt-5 border-t border-color_3 pt-4 text-xs leading-5 text-color_5">
                Mark it as in progress or completed. Index keeps it in your
                library for the next visit.
              </p>
            </section>
          </aside>
        </div>
      </article>

      {/* ========================================================================= */}
      {/* PRIVATE NOTES (Keep personal takeaways beside the resource)                */}
      {/* ========================================================================= */}
      {user && (
        <section className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-7">
          <div className="flex items-center gap-2">
            <NotebookPen size={18} className="text-color_6" />
            <h2 className="text-lg font-semibold">My private note</h2>
          </div>
          <p className="mt-1 text-sm text-color_5">
            Only you can see this note.
          </p>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            maxLength={5000}
            placeholder="What do you want to remember?"
            className="mt-4 w-full rounded-xl border border-color_3 bg-color_1 p-4 text-sm outline-none focus:border-color_6"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-color_5">
              {note.length}/5000 characters
            </span>
            <button
              type="button"
              onClick={() => void submitNote()}
              disabled={busy}
              className="rounded-full bg-color_6 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Save note
            </button>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* READER REVIEWS (Let readers learn from other readers)                      */}
      {/* ========================================================================= */}
      <section className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-color_6">
              Reader feedback
            </p>
            <h2 className="mt-1 text-xl font-semibold">What people think</h2>
          </div>
          <span className="text-sm text-color_5">
            {reviews.length} reviews
          </span>
        </div>
        {reviews.length ? (
          <div className="mt-5 space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="border-t border-color_3 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{review.userName}</p>
                  <span className="flex items-center gap-1 text-xs text-amber-500">
                    <Star size={13} fill="currentColor" /> {review.rating}/5
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-color_5">
                  {review.comment}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 text-sm text-color_5">
            No reviews yet. Be the first to share a thought.
          </p>
        )}

        {user && !hasReviewed && (
          <div className="mt-6 border-t border-color_3 pt-5">
            <h3 className="font-semibold">Add your review</h3>
            <div className="mt-3 flex gap-2" aria-label="Choose a rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={value + " stars"}
                  className={value <= rating ? "text-amber-500" : "text-color_5"}
                >
                  <Star
                    size={21}
                    fill={value <= rating ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="What made this resource useful?"
              className="mt-3 w-full rounded-xl border border-color_3 bg-color_1 p-4 text-sm outline-none focus:border-color_6"
            />
            <button
              type="button"
              onClick={() => void submitReview()}
              disabled={busy || comment.trim().length < 3}
              className="mt-3 rounded-full bg-color_6 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Post review
            </button>
          </div>
        )}
        {!user && (
          <Link
            href={"/login?next=%2Fcontent_library%2Fresource%2F" + resource.id}
            className="mt-5 inline-flex rounded-full border border-color_3 px-4 py-2.5 text-sm font-semibold hover:bg-color_3"
          >
            Sign in to leave a review
          </Link>
        )}
        {message && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-color_3 bg-color_1 p-3 text-sm text-color_5"
          >
            {message}
          </p>
        )}
      </section>

      {/* ========================================================================= */}
      {/* PREVIOUS AND NEXT (Give readers a natural next step)                       */}
      {/* ========================================================================= */}
      {(previousResource || nextResource) && (
        <nav className="mt-8 grid gap-3 sm:grid-cols-2">
          {previousResource ? (
            <Link
              href={"/content_library/resource/" + previousResource.id}
              className="rounded-2xl border border-color_3 bg-color_2 p-4 hover:border-color_6/50"
            >
              <span className="flex items-center gap-2 text-xs text-color_5">
                <ArrowLeft size={14} /> Previous resource
              </span>
              <span className="mt-2 block font-semibold">
                {previousResource.title}
              </span>
            </Link>
          ) : <span />}
          {nextResource && (
            <Link
              href={"/content_library/resource/" + nextResource.id}
              className="rounded-2xl border border-color_3 bg-color_2 p-4 text-right hover:border-color_6/50"
            >
              <span className="flex items-center justify-end gap-2 text-xs text-color_5">
                Next resource <ArrowRight size={14} />
              </span>
              <span className="mt-2 block font-semibold">
                {nextResource.title}
              </span>
            </Link>
          )}
        </nav>
      )}

      {/* ========================================================================= */}
      {/* RELATED RESOURCES (Keep readers exploring the same subject)                */}
      {/* ========================================================================= */}
      {relatedResources.length > 0 && (
        <section className="mt-12">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-color_6">
              Keep exploring
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              Related resources
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {relatedResources.map((item) => (
              <ResourceCard
                key={item.id}
                resource={item}
                isSaved={savedIds.includes(item.id)}
                signedIn={Boolean(user)}
                canEditResources={canEditResources}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
