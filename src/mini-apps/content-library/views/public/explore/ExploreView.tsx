"use client";

// =============================================================================
// EXPLORE VIEW (Turn the library into a place people want to browse)
// =============================================================================
import { useMemo, useState } from "react";
import { Search, Sparkles, BookOpen, Layers3, Users } from "lucide-react";
import type { AuthUser } from "@/MainApp/server";
import type { LibraryResource } from "../../../features/content/content.types";
import type { LibraryReview } from "../../../features/reviews/review.queries";
import { ResourceCard } from "../../../shared/components/ResourceCard";

export function ExploreView({
  user,
  resources,
  reviews,
  categories,
  savedIds,
}: {
  user: AuthUser | null;
  resources: LibraryResource[];
  reviews: LibraryReview[];
  categories: Array<{ id: string; name: string }>;
  savedIds: string[];
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [type, setType] = useState("All");

  // Filter the loaded page data locally, without another database request.
  const visibleResources = useMemo(() => {
    const term = search.trim().toLowerCase();
    return resources.filter((resource) => {
      const matchesText = !term || [
        resource.title,
        resource.description,
        resource.categoryName,
        ...resource.tags,
      ].join(" ").toLowerCase().includes(term);
      const matchesCategory = category === "All" || resource.categoryName === category;
      const matchesType = type === "All" || resource.type === type;
      return matchesText && matchesCategory && matchesType;
    });
  }, [resources, search, category, type]);

  const featured = resources.filter((resource) => resource.isFeatured).slice(0, 3);

  return (
    <div data-inspector-name="INDEX-PUBLIC-EXPLORE-VIEW" data-component="ExploreView">
      {/* ========================================================================= */}
      {/* HERO SECTION (Show the promise before asking readers to search)          */}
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
            <span className="block text-color_6">Find it when you need it.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-color_5 sm:text-lg">
            Explore hand-picked articles, tools, videos, and ideas. Save what
            matters. Build a library that grows with you.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#library-search" className="rounded-full bg-color_6 px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
              Explore the library
            </a>
            {user ? (
              <a href="/content_library/my-library" className="rounded-full border border-color_3 px-5 py-3 text-sm font-semibold hover:bg-color_3">
                Open my library
              </a>
            ) : (
              <a href="/register?next=%2Fcontent_library%2Fmy-library" className="rounded-full border border-color_3 px-5 py-3 text-sm font-semibold hover:bg-color_3">
                Create your free library
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* QUICK PROOF (Show readers what they can find here)                        */}
      {/* ========================================================================= */}
      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: BookOpen, label: "Useful resources", value: resources.length },
          { icon: Layers3, label: "Topics to explore", value: categories.length },
          { icon: Users, label: "Reader reviews", value: reviews.length },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-4 rounded-2xl border border-color_3 bg-color_2 p-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-color_6/10 text-color_6">
              <item.icon size={20} />
            </span>
            <div>
              <p className="text-2xl font-semibold tabular-nums">{item.value}</p>
              <p className="text-xs text-color_5">{item.label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* ========================================================================= */}
      {/* FEATURED RESOURCES (Put the best starting points within reach)            */}
      {/* ========================================================================= */}
      {featured.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Editor's picks</p>
              <h2 className="mt-2 text-2xl font-semibold">Worth your attention</h2>
            </div>
            <span className="text-xs text-color_5">{featured.length} picks</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} isSaved={savedIds.includes(resource.id)} signedIn={Boolean(user)} />
            ))}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* SEARCH AND FILTERS (Make a large library feel easy to scan)               */}
      {/* ========================================================================= */}
      <section id="library-search" className="mt-14 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">The collection</p>
            <h2 className="mt-2 text-2xl font-semibold">Explore everything</h2>
          </div>
          <p className="text-sm text-color_5">{visibleResources.length} results</p>
        </div>
        <div className="mt-5 grid gap-3 rounded-2xl border border-color_3 bg-color_2 p-3 md:grid-cols-[1fr_190px_160px]">
          <label className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_1 px-4">
            <Search size={18} className="shrink-0 text-color_5" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles, topics, and tags..." className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-color_5" />
          </label>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="h-12 rounded-xl border border-color_3 bg-color_1 px-3 text-sm">
            <option>All</option>
            {categories.map((item) => <option key={item.id}>{item.name}</option>)}
          </select>
          <select value={type} onChange={(event) => setType(event.target.value)} className="h-12 rounded-xl border border-color_3 bg-color_1 px-3 text-sm">
            <option>All</option>
            {["article", "link", "video", "podcast", "document", "note", "file"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        {visibleResources.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleResources.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} isSaved={savedIds.includes(resource.id)} signedIn={Boolean(user)} />
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-color_3 px-6 py-14 text-center">
            <Search size={26} className="mx-auto text-color_5" />
            <h3 className="mt-3 font-semibold">No resources match that search</h3>
            <p className="mt-1 text-sm text-color_5">Try another word or clear a filter.</p>
            <button type="button" onClick={() => { setSearch(""); setCategory("All"); setType("All"); }} className="mt-4 rounded-full border border-color_3 px-4 py-2 text-sm font-semibold hover:bg-color_3">
              Clear filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
