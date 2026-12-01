"use client";

// =============================================================================
// MY LIBRARY VIEW (Show readers what they save, finish, and learn)
// =============================================================================
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, BookOpenCheck, CheckCircle2, Search, TrendingUp } from "lucide-react";
import { updateBookmarkStatus } from "../../../features/bookmarks/bookmark.actions";
import type { LibraryBookmark } from "../../../features/bookmarks/bookmark.queries";
import type { LibraryResource } from "../../../features/content/content.types";

export function MyLibraryView({ bookmarks, resources }: { bookmarks: LibraryBookmark[]; resources: LibraryResource[] }) {
  // Keep search, filters, and status feedback close to the reader's list.
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  // Match saved items to resources and apply the reader's filters.
  const items = useMemo(() => {
    const resourceMap = new Map(resources.map((resource) => [resource.id, resource]));
    return bookmarks.flatMap((bookmark) => {
      const resource = resourceMap.get(bookmark.contentId);
      if (!resource || (filter !== "all" && bookmark.status !== filter)) return [];
      const searchText = (resource.title + " " + resource.description + " " + resource.tags.join(" ")).toLowerCase();
      if (search && !searchText.includes(search.toLowerCase())) return [];
      return [{ bookmark, resource }];
    });
  }, [bookmarks, resources, filter, search]);

  // Save a status change so the dashboard stays in step with the database.
  async function changeStatus(id: string, status: LibraryBookmark["status"]) {
    setBusyId(id);
    try {
      await updateBookmarkStatus(id, status);
    } finally {
      setBusyId("");
    }
  }

  // Count each reading stage and calculate progress across saved resources.
  const counts = {
    saved: bookmarks.filter((item) => item.status === "saved").length,
    reading: bookmarks.filter((item) => item.status === "reading").length,
    completed: bookmarks.filter((item) => item.status === "completed").length,
  };
  const averageProgress = bookmarks.length ? Math.round(bookmarks.reduce((total, item) => total + item.progressPercent, 0) / bookmarks.length) : 0;
  const recentItems = [...items].sort((a, b) => (b.bookmark.created_at || "").localeCompare(a.bookmark.created_at || ""));

  return (
    <div data-inspector-name="INDEX-MY-LIBRARY-LEARNING-DASHBOARD" data-component="MyLibraryView" className="mx-auto max-w-6xl">
      {/* ========================================================================= */}
      {/* DASHBOARD HEADER (Show the reader what their library helps them do)       */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Your learning space</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">My library</h1>
          <p className="mt-2 text-sm text-color_5">Pick up where you left off. See what you finish.</p>
        </div>
        <Link href="/content_library/my-library/collections" className="rounded-full border border-color_3 px-4 py-2.5 text-sm font-semibold hover:bg-color_3">My collections</Link>
      </div>
      {/* ========================================================================= */}
      {/* LEARNING METRICS (Turn saved items into a clear picture of progress)      */}
      {/* ========================================================================= */}
      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Saved for later", value: counts.saved, icon: Bookmark },
          { label: "In progress", value: counts.reading, icon: BookOpenCheck },
          { label: "Completed", value: counts.completed, icon: CheckCircle2 },
          { label: "Library progress", value: averageProgress + "%", icon: TrendingUp },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <item.icon size={19} className="text-color_6" />
            <p className="mt-4 text-3xl font-semibold tabular-nums">{item.value}</p>
            <p className="mt-1 text-xs text-color_5">{item.label}</p>
          </div>
        ))}
      </div>
      {/* ========================================================================= */}
      {/* LEARNING PROGRESS (Show how much of the saved library is complete)        */}
      {/* ========================================================================= */}
      <section className="mt-5 rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Your learning progress</h2>
            <p className="mt-1 text-sm text-color_5">{counts.completed} of {bookmarks.length} saved resources completed</p>
          </div>
          <span className="text-sm font-semibold tabular-nums">{averageProgress}%</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-color_3">
          <div className="h-full rounded-full bg-color_6 transition-all" style={{ width: averageProgress + "%" }} />
        </div>
      </section>
      {/* ========================================================================= */}
      {/* SEARCH AND FILTERS (Find the right resource without digging)               */}
      {/* ========================================================================= */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-3 rounded-xl border border-color_3 bg-color_2 px-4">
          <Search size={17} className="text-color_5" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles, descriptions, and tags..." className="h-12 w-full bg-transparent text-sm outline-none" />
        </label>
        <select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-12 rounded-xl border border-color_3 bg-color_2 px-4 text-sm">
          <option value="all">All saved items</option>
          <option value="saved">Saved for later</option>
          <option value="reading">In progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      {/* ========================================================================= */}
      {/* READING LIST (Put the next useful action beside every saved resource)     */}
      {/* ========================================================================= */}
      {recentItems.length ? (
        <div className="mt-5 divide-y divide-color_3 overflow-hidden rounded-2xl border border-color_3 bg-color_2">
          {recentItems.map(({ bookmark, resource }) => (
            <div key={bookmark.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0 flex-1">
                <Link href={"/content_library/resource/" + resource.id} className="font-semibold hover:text-color_6">{resource.title}</Link>
                <p className="mt-1 line-clamp-2 text-sm text-color_5">{resource.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-wide text-color_5">
                  <span>{resource.type} · {resource.readTime} min</span>
                  <span>{bookmark.progressPercent}% read</span>
                </div>
                <div className="mt-2 h-1.5 max-w-xl overflow-hidden rounded-full bg-color_3">
                  <div className="h-full rounded-full bg-color_6" style={{ width: bookmark.progressPercent + "%" }} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={"/content_library/resource/" + resource.id} className="rounded-full bg-color_6 px-4 py-2.5 text-xs font-semibold text-white">{bookmark.progressPercent > 0 ? "Continue" : "Start reading"}</Link>
                <select aria-label={"Reading status for " + resource.title} value={bookmark.status} disabled={busyId === bookmark.id} onChange={(event) => void changeStatus(bookmark.id, event.target.value as LibraryBookmark["status"])} className="h-10 rounded-xl border border-color_3 bg-color_1 px-3 text-xs font-semibold">
                  <option value="saved">Saved</option>
                  <option value="reading">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-color_3 px-6 py-16 text-center">
          <Bookmark size={28} className="mx-auto text-color_5" />
          <h2 className="mt-4 text-lg font-semibold">Your library starts here</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-color_5">Save a resource while you explore. It will be waiting here when you need it.</p>
          <Link href="/content_library/explore" className="mt-5 inline-flex rounded-full bg-color_6 px-5 py-2.5 text-sm font-semibold text-white">Explore resources</Link>
        </div>
      )}
    </div>
  );
}
