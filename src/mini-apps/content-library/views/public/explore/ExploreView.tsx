"use client";

// =============================================================================
// EXPLORE VIEW (Help readers find useful resources and keep learning)
// =============================================================================
import { useMemo, useState } from "react";
import {
  Search,
  Sparkles,
  BookOpen,
  Layers3,
  Users,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import type { AuthUser } from "@/MainApp";
import type { LibraryResource } from "../../../shared/types/content.types";
import type { LibraryBookmark } from "../../../features/bookmarks/bookmark.queries";
import type { LibraryReview } from "../../../features/reviews/review.queries";
import { toggleBookmark } from "../../../features/bookmarks/bookmark.actions";
import { ResourceCard } from "../../../shared/components/ResourceCard";

type ReadingItem = {
  bookmark: LibraryBookmark;
  resource: LibraryResource;
};

export function ExploreView({
  user,
  resources,
  reviews,
  categories,
  savedIds,
  readingItems,
  canEditResources,
}: {
  user: AuthUser | null;
  resources: LibraryResource[];
  reviews: LibraryReview[];
  categories: Array<{ id: string; name: string }>;
  savedIds: string[];
  readingItems: ReadingItem[];
  canEditResources: boolean;
}) {
  // Keep search and filters quick by working with the page's loaded data.
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [type, setType] = useState("All");

  // Show matching resources without another database request.
  const visibleResources = useMemo(() => {
    const term = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesText = !term || [
        resource.title,
        resource.description,
        resource.categoryName,
        ...resource.tags,
      ].join(" ").toLowerCase().includes(term);
      const matchesCategory = category === "All" ||
        resource.categoryName === category;
      const matchesType = type === "All" || resource.type === type;

      return matchesText && matchesCategory && matchesType;
    });
  }, [resources, search, category, type]);

  // Put editor picks first so new visitors have a clear place to start.
  const featured = resources
    .filter((resource) => resource.isFeatured)
    .slice(0, 3);

  // Show the newest resources before older items.
  const recentlyAdded = resources.slice(0, 4);

  // Use reader reviews as a simple signal for resources people value.
  const popular = [...resources]
    .map((resource) => ({
      resource,
      reviewCount: reviews.filter(
        (review) => review.contentId === resource.id,
      ).length,
    }))
    .filter((item) => item.reviewCount > 0)
    .sort((first, second) => second.reviewCount - first.reviewCount)
    .slice(0, 3)
    .map((item) => item.resource);

  // Suggest related topics based on the reader's current interests.
  const savedCategories = new Set(
    resources
      .filter((resource) => savedIds.includes(resource.id))
      .map((resource) => resource.categoryName)
      .filter(Boolean),
  );
  const recommended = resources
    .filter((resource) =>
      !savedIds.includes(resource.id) &&
      savedCategories.has(resource.categoryName),
    )
    .slice(0, 3);

  // Reset every filter so readers can start a fresh search.
  function clearFilters() {
    setSearch("");
    setCategory("All");
    setType("All");
  }

  return (
    <div
      data-inspector-name="INDEX-PUBLIC-EXPLORE-VIEW"
      data-component="ExploreView"
    >
      {/* ========================================================================= */}
      {/* HERO SECTION (Make the next useful resource easy to find)                 */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden rounded-3xl border border-color_3 bg-color_2 px-6 py-10 sm:px-10 sm:py-14">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-color_3 bg-color_1/60 px-3 py-1.5 text-xs font-semibold text-color_5">
            <Sparkles size={14} className="text-color_6" />
            A library built around curiosity
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Keep the good stuff.
            <span className="block text-color_6">
              Find it when you need it.
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-color_5 sm:text-lg">
            Explore hand-picked articles, tools, videos, and ideas. Save what
            matters. Build a library that grows with you.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#library-search"
              className="rounded-full bg-color_6 px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Explore the library
            </a>
            {user ? (
              <a
                href="/content_library/my-library"
                className="rounded-full border border-color_3 px-5 py-3 text-sm font-semibold hover:bg-color_3"
              >
                Open my library
              </a>
            ) : (
              <a
                href="/register?next=%2Fcontent_library%2Fmy-library"
                className="rounded-full border border-color_3 px-5 py-3 text-sm font-semibold hover:bg-color_3"
              >
                Create your free library
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* QUICK PROOF (Show the depth of the library at a glance)                    */}
      {/* ========================================================================= */}
      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: BookOpen, label: "Useful resources", value: resources.length },
          { icon: Layers3, label: "Topics to explore", value: categories.length },
          { icon: Users, label: "Reader reviews", value: reviews.length },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-4 rounded-2xl border border-color_3 bg-color_2 p-4"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-color_6/10 text-color_6">
              <item.icon size={20} />
            </span>
            <div>
              <p className="text-2xl font-semibold tabular-nums">
                {item.value}
              </p>
              <p className="text-xs text-color_5">{item.label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* ========================================================================= */}
      {/* CONTINUE READING (Bring unfinished resources back within reach)           */}
      {/* ========================================================================= */}
      {user && readingItems.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
                Pick up where you left off
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                Continue reading
              </h2>
            </div>
            <Link
              href="/content_library/my-library"
              className="inline-flex items-center gap-1 text-xs font-semibold text-color_6"
            >
              View library <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {readingItems.slice(0, 2).map(({ bookmark, resource }) => (
              <Link
                key={bookmark.id}
                href={"/content_library/resource/" + resource.id}
                className="flex min-w-0 items-center gap-4 rounded-2xl border border-color_3 bg-color_2 p-4 transition hover:border-color_6/50"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-color_6/10 text-color_6">
                  <BookOpen size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {resource.title}
                  </p>
                  <p className="mt-1 text-xs text-color_5">
                    {resource.readTime} min read · In progress
                  </p>
                </div>
                <ArrowRight size={16} className="shrink-0 text-color_5" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* FEATURED RESOURCES (Put the strongest starting points first)              */}
      {/* ========================================================================= */}
      {featured.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
                Editor's picks
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                Worth your attention
              </h2>
            </div>
            <span className="text-xs text-color_5">
              {featured.length} picks
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                isSaved={savedIds.includes(resource.id)}
                signedIn={Boolean(user)}
                canEditResources={canEditResources}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* RECOMMENDATIONS (Use saved topics to surface the next good read)            */}
      {/* ========================================================================= */}
      {user && recommended.length > 0 && (
        <section className="mt-12">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
              Based on your library
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              You may also like
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recommended.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                isSaved={false}
                signedIn
                canEditResources={canEditResources}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* RECENTLY ADDED (Give returning readers a reason to look again)             */}
      {/* ========================================================================= */}
      {recentlyAdded.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
                Fresh from the studio
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                Recently added
              </h2>
            </div>
            <span className="text-xs text-color_5">
              {recentlyAdded.length} new resources
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recentlyAdded.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                isSaved={savedIds.includes(resource.id)}
                signedIn={Boolean(user)}
                canEditResources={canEditResources}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* POPULAR RESOURCES (Use reader feedback to highlight trusted picks)         */}
      {/* ========================================================================= */}
      {popular.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
                Reader favorites
              </p>
              <h2 className="mt-2 text-2xl font-semibold">
                Popular resources
              </h2>
            </div>
            <TrendingUp size={19} className="text-color_6" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {popular.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                isSaved={savedIds.includes(resource.id)}
                signedIn={Boolean(user)}
                canEditResources={canEditResources}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* TOPIC BROWSER (Help readers jump straight to a subject)                    */}
      {/* ========================================================================= */}
      {categories.length > 0 && (
        <section className="mt-12">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
              Browse by topic
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              Find your next rabbit hole
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCategory(item.name);
                  document.getElementById("library-search")?.scrollIntoView({
                    behavior: "smooth",
                  });
                }}
                className="rounded-full border border-color_3 bg-color_2 px-4 py-2.5 text-sm font-semibold text-color_5 transition hover:border-color_6 hover:text-color_4"
              >
                {item.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* SEARCH AND FILTERS (Make a large library feel easy to scan)                */}
      {/* ========================================================================= */}
      <section id="library-search" className="mt-14 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">
              The collection
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              Explore everything
            </h2>
          </div>
          <p className="text-sm text-color_5">
            {visibleResources.length} results
          </p>
        </div>
        <div className="mt-5 grid gap-3 rounded-2xl border border-color_3 bg-color_2 p-3 md:grid-cols-[1fr_190px_160px]">
          <label className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_1 px-4">
            <Search size={18} className="shrink-0 text-color_5" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search titles, topics, and tags..."
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-color_5"
            />
          </label>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-12 rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
          >
            <option>All</option>
            {categories.map((item) => (
              <option key={item.id}>{item.name}</option>
            ))}
          </select>
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="h-12 rounded-xl border border-color_3 bg-color_1 px-3 text-sm"
          >
            <option>All</option>
            {["article", "link", "video", "podcast", "document", "note", "file"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        {visibleResources.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleResources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                isSaved={savedIds.includes(resource.id)}
                signedIn={Boolean(user)}
                canEditResources={canEditResources}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-color_3 px-6 py-14 text-center">
            <Search size={26} className="mx-auto text-color_5" />
            <h3 className="mt-3 font-semibold">
              No resources match that search
            </h3>
            <p className="mt-1 text-sm text-color_5">
              Try another word or clear a filter.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-full border border-color_3 px-4 py-2 text-sm font-semibold hover:bg-color_3"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
