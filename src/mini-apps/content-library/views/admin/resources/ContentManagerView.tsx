"use client";

// =============================================================================
// CONTENT MANAGER (Help admins find and manage every resource)
// =============================================================================
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FilePlus2, Pencil, Search, Trash2 } from "lucide-react";
import type { LibraryResource } from "../../../features/content/content.types";
import { deleteResource } from "../../../features/content/content.actions";

export function ContentManagerView({
  resources,
}: {
  resources: LibraryResource[];
}) {
  const router = useRouter();

  // Keep the resource list easy to scan as the library grows.
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  // Filter by title, type, and category without another database request.
  const visibleResources = useMemo(() => {
    const term = search.trim().toLowerCase();

    return resources.filter((item) =>
      [item.title, item.type, item.categoryName]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [resources, search]);

  // Delete only after the admin confirms the action.
  async function removeResource(id: string) {
    if (!window.confirm(
      "Delete this resource and its related notes, saves, and reviews?",
    )) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      await deleteResource(id);
      setMessage("Resource deleted.");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not delete this resource.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      data-inspector-name="INDEX-ADMIN-RESOURCE-LIST"
      data-component="ContentManagerView"
    >
      {/* ========================================================================= */}
      {/* PAGE HEADER (Make the next admin action easy to spot)                     */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
            Studio / Resources
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Manage resources</h1>
          <p className="mt-2 text-sm text-color_5">
            Find a resource, edit its story, or publish something new.
          </p>
        </div>
        <Link
          href="/content_library/admin/content/new"
          className="inline-flex items-center gap-2 rounded-full bg-color_6 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <FilePlus2 size={16} /> New resource
        </Link>
      </div>

      {/* ========================================================================= */}
      {/* RESOURCE LIST (Keep drafts and published items in one clear place)         */}
      {/* ========================================================================= */}
      <section className="mt-7 rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Your content</h2>
          <span className="text-xs text-color_5">
            {resources.length} total
          </span>
        </div>
        <label className="mt-4 flex items-center gap-3 rounded-xl border border-color_3 bg-color_1 px-3">
          <Search size={16} className="text-color_5" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search resources..."
            className="h-11 w-full bg-transparent text-sm outline-none"
          />
        </label>

        {message && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-color_3 bg-color_1 p-3 text-sm text-color_5"
          >
            {message}
          </p>
        )}

        <div className="mt-3 divide-y divide-color_3">
          {visibleResources.map((resource) => (
            <div
              key={resource.id}
              className="flex flex-wrap items-center gap-3 py-4"
            >
              <div className="min-w-0 flex-1">
                <Link
                  href={"/content_library/admin/content/" + resource.id}
                  className="truncate text-sm font-semibold hover:text-color_6"
                >
                  {resource.title}
                </Link>
                <p className="mt-1 text-xs text-color_5">
                  {resource.type} · {resource.categoryName || "Uncategorized"}
                </p>
              </div>
              <span
                className={
                  resource.isPublished
                    ? "text-[10px] font-semibold text-emerald-500"
                    : "text-[10px] font-semibold text-amber-500"
                }
              >
                {resource.isPublished ? "LIVE" : "DRAFT"}
              </span>
              <Link
                href={"/content_library/admin/content/" + resource.id}
                aria-label={"Edit " + resource.title}
                className="rounded-lg border border-color_3 p-2 hover:bg-color_3"
              >
                <Pencil size={14} />
              </Link>
              <button
                type="button"
                onClick={() => void removeResource(resource.id)}
                disabled={busy}
                aria-label={"Delete " + resource.title}
                className="rounded-lg border border-color_3 p-2 text-color_5 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {!visibleResources.length && (
            <p className="py-10 text-center text-sm text-color_5">
              No resources match that search.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
