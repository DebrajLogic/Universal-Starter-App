"use client";

// =============================================================================
// MY LIBRARY VIEW (Turn saved resources into a reading plan)
// =============================================================================
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bookmark, BookOpenCheck, CheckCircle2, Search } from "lucide-react";
import { updateBookmarkStatus } from "../../../features/bookmarks/bookmark.actions";
import type { LibraryBookmark } from "../../../features/bookmarks/bookmark.queries";
import type { LibraryResource } from "../../../features/content/content.types";

export function MyLibraryView({
  bookmarks,
  resources,
}: {
  bookmarks: LibraryBookmark[];
  resources: LibraryResource[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  const items = useMemo(() => {
    const resourceMap = new Map(resources.map((resource) => [resource.id, resource]));
    return bookmarks.flatMap((bookmark) => {
      const resource = resourceMap.get(bookmark.contentId);
      if (!resource) return [];
      if (filter !== "all" && bookmark.status !== filter) return [];
      if (search && !resource.title.toLowerCase().includes(search.toLowerCase())) return [];
      return [{ bookmark, resource }];
    });
  }, [bookmarks, resources, filter, search]);

  // Save progress so readers can return to the right place later.
  async function changeStatus(id: string, status: LibraryBookmark["status"]) {
    setBusyId(id);
    try {
      await updateBookmarkStatus(id, status);
      router.refresh();
    } finally {
      setBusyId("");
    }
  }

  const counts = {
    saved: bookmarks.filter((item) => item.status === "saved").length,
    reading: bookmarks.filter((item) => item.status === "reading").length,
    completed: bookmarks.filter((item) => item.status === "completed").length,
  };

  return (
    <div data-inspector-name="INDEX-MY-LIBRARY-VIEW" data-component="MyLibraryView">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Your space</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">My library</h1>
          <p className="mt-2 text-sm text-color_5">Everything you save, all in one place.</p>
        </div>
        <Link href="/content_library/my-library/collections" className="rounded-full border border-color_3 px-4 py-2.5 text-sm font-semibold hover:bg-color_3">My collections</Link>
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Saved for later", value: counts.saved, icon: Bookmark },
          { label: "In progress", value: counts.reading, icon: BookOpenCheck },
          { label: "Completed", value: counts.completed, icon: CheckCircle2 },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <item.icon size={19} className="text-color_6" />
            <p className="mt-4 text-3xl font-semibold tabular-nums">{item.value}</p>
            <p className="mt-1 text-xs text-color_5">{item.label}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-3 rounded-xl border border-color_3 bg-color_2 px-4">
          <Search size={17} className="text-color_5" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a saved resource..." className="h-12 w-full bg-transparent text-sm outline-none" />
        </label>
        <select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-12 rounded-xl border border-color_3 bg-color_2 px-4 text-sm">
          <option value="all">All saved items</option>
          <option value="saved">Saved for later</option>
          <option value="reading">In progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      {items.length ? (
        <div className="mt-5 divide-y divide-color_3 overflow-hidden rounded-2xl border border-color_3 bg-color_2">
          {items.map(({ bookmark, resource }) => (
            <div key={bookmark.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <Link href={"/content_library/resource/" + resource.id} className="font-semibold hover:text-color_6">{resource.title}</Link>
                <p className="mt-1 line-clamp-2 text-sm text-color_5">{resource.description}</p>
                <p className="mt-2 text-[11px] uppercase tracking-wide text-color_5">{resource.type} · {resource.readTime} min</p>
              </div>
              <select value={bookmark.status} disabled={busyId === bookmark.id} onChange={(event) => void changeStatus(bookmark.id, event.target.value as LibraryBookmark["status"])} className="h-10 shrink-0 rounded-xl border border-color_3 bg-color_1 px-3 text-xs font-semibold">
                <option value="saved">Saved</option>
                <option value="reading">In progress</option>
                <option value="completed">Completed</option>
              </select>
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
