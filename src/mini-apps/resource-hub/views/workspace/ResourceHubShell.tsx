"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Archive, Folder, Heart, Home, Inbox, Library, Plus, Search, StickyNote, Trash2 } from "lucide-react";
import type { ResourceRecord } from "../../shared/types/resource.types";

type ViewName = "overview" | "inbox" | "library" | "collections" | "notes" | "favorites" | "trash";
type Props = { activeView: ViewName; initialResources: ResourceRecord[]; initialCollections: { id: string; name: string }[]; userName: string };

const NAV = [
  { id: "overview", label: "Overview", href: "/resource_hub", icon: Home },
  { id: "inbox", label: "Inbox", href: "/resource_hub/inbox", icon: Inbox },
  { id: "library", label: "My Library", href: "/resource_hub/library", icon: Library },
  { id: "collections", label: "Collections", href: "/resource_hub/collections", icon: Folder },
  { id: "notes", label: "Notes", href: "/resource_hub/notes", icon: StickyNote },
  { id: "favorites", label: "Favorites", href: "/resource_hub/favorites", icon: Heart },
  { id: "trash", label: "Trash", href: "/resource_hub/trash", icon: Trash2 },
] as const;

// COMPONENT INSPECTOR: Keep this label tied to the Resource Hub workspace.
export function ResourceHubShell({ activeView, initialResources, initialCollections, userName }: Props) {
  const [resources] = useState(initialResources);
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return resources.filter((item) => {
      const matches = !query || [item.title, item.description, item.category, ...item.tags].join(" ").toLowerCase().includes(query);
      if (!matches) return false;
      if (activeView === "inbox") return item.status === "inbox";
      if (activeView === "library") return item.status === "library";
      if (activeView === "notes") return item.kind === "note" && item.status !== "trash";
      if (activeView === "favorites") return item.isFavorite && item.status !== "trash";
      if (activeView === "trash") return item.status === "trash";
      return item.status !== "trash";
    });
  }, [resources, search, activeView]);
  const title = NAV.find((item) => item.id === activeView)?.label || "Resource Hub";

  return (
    <div data-component-id="RH-MAIN-WORKSPACE" data-inspector-name="Resource Hub Main Workspace" data-source="src/mini-apps/resource-hub/views/workspace/ResourceHubShell.tsx" className="min-h-screen bg-color_1 text-color_4 lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-color_3 bg-color_2/70 p-5 lg:block">
        <Link href="/resource_hub" className="flex items-center gap-3 rounded-xl p-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6 text-white"><Archive size={20} /></span>
          <span><b className="block text-sm">Resource Hub</b><small className="text-color_5">Your personal library</small></span>
        </Link>
        <nav aria-label="Resource Hub navigation" className="mt-9 space-y-1">
          {NAV.map((item) => { const Icon = item.icon; return <Link key={item.id} href={item.href} aria-current={item.id === activeView ? "page" : undefined} className={"flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm " + (item.id === activeView ? "bg-color_6/15 font-semibold text-color_6" : "text-color_5 hover:bg-color_1 hover:text-color_4")}><Icon size={17} />{item.label}</Link>; })}
        </nav>
        <p className="mt-12 rounded-xl border border-color_3 bg-color_1 p-4 text-xs leading-5 text-color_5">Save the original. Add a few details. Find it later.</p>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-color_3 bg-color_1/95 px-4 py-4 backdrop-blur sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_6">Resource Hub / {title}</p><h1 className="mt-1 text-xl font-bold sm:text-2xl">{activeView === "overview" ? "Everything worth keeping." : title}</h1><p className="mt-1 text-xs text-color_5">Welcome back, {userName || "there"}.</p></div>
            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-color_3 bg-color_2 px-3 py-2.5 sm:w-72"><Search size={16} className="text-color_5" /><input aria-label="Search resources" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your library..." className="min-w-0 w-full bg-transparent text-sm outline-none" /></label>
          </div>
          <nav aria-label="Mobile Resource Hub navigation" className="mt-4 flex gap-1 overflow-x-auto pb-1 lg:hidden">{NAV.map((item) => <Link key={item.id} href={item.href} className={"shrink-0 rounded-lg px-3 py-2 text-xs font-semibold " + (item.id === activeView ? "bg-color_6/15 text-color_6" : "text-color_5")}>{item.label}</Link>)}</nav>
        </header>
        <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
          <section className="rounded-3xl border border-color_3 bg-gradient-to-br from-color_6/20 via-color_2 to-color_2 p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_6">Your personal library</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Keep the useful stuff. Find it when you need it.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-color_5">Save files, links, and notes. Add tags. Build collections around the things you want to keep close.</p>
          </section>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[["Saved items", resources.filter((item) => item.status !== "trash").length],["Inbox",resources.filter((item) => item.status === "inbox").length],["Collections",initialCollections.length],["Favorites",resources.filter((item) => item.isFavorite && item.status !== "trash").length]].map(([label,value]) => <div key={String(label)} className="rounded-2xl border border-color_3 bg-color_2 p-4"><p className="text-xs text-color_5">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></div>)}
          </div>
          <section data-component-id="RH-RESOURCE-LIST" data-inspector-name="Resource Hub Resource List" className="space-y-4">
            <div><h2 className="text-xl font-semibold">{activeView === "overview" ? "Recently captured" : title}</h2><p className="mt-1 text-sm text-color_5">{filtered.length} {filtered.length === 1 ? "item" : "items"} found.</p></div>
            {filtered.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((item) => <article key={item.id} className="rounded-2xl border border-color_3 bg-color_2 p-4"><p className="text-xs font-semibold uppercase text-color_6">{item.kind}</p><h3 className="mt-2 font-semibold">{item.title}</h3><p className="mt-1 line-clamp-3 text-sm text-color_5">{item.description || item.body || item.fileName || item.sourceUrl}</p><div className="mt-3 flex flex-wrap gap-1">{item.tags.map((tag) => <span key={tag} className="rounded-full border border-color_3 px-2 py-1 text-[10px] text-color_5">#{tag}</span>)}</div></article>)}</div> : <div className="rounded-2xl border border-dashed border-color_3 px-6 py-10 text-center text-sm text-color_5">Nothing here yet. Add a file, link, or note to get started.</div>}
          </section>
          <div className="flex flex-wrap gap-2 text-xs text-color_5"><span>Local JSON storage</span><span>·</span><span>20 MB per file</span><span>·</span><span>No AI processing</span><span>·</span><span>Original files stay intact</span></div>
        </div>
      </main>
    </div>
  );
}
