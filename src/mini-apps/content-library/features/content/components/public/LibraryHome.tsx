'use client';

// ============================================================================
// CONTENT LIBRARY — PUBLIC HOME
// Location: features/content/components/public/LibraryHome.tsx
// Purpose: Display published resources passed in by the Server Component.
// ============================================================================

import Link from "next/link";
import type { AuthUser } from "@/MainApp/server";
import type { LibraryResource } from "../../content.types";

export function LibraryHome({ user, resources }: { user: AuthUser | null; resources: LibraryResource[] }) {
  return (
    <>
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-color_6">Your personal resource hub</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-color_4">Keep your useful stuff in one place.</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-color_5">
          Save articles, links, videos, notes, and files. Add a title, choose a category, and keep everything easy to find.
        </p>
        {user && <p className="mt-5 rounded-lg border border-color_3 bg-color_2 px-4 py-3 text-sm">Signed in as <strong>{user.name}</strong>. Your account role is <strong>{user.role}</strong>.</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/content_library/my-library" className="rounded-lg bg-color_6 px-5 py-3 text-sm font-semibold text-white hover:opacity-90">Open my library</Link>
          {user?.role === "admin" && <Link href="/content_library/admin" className="rounded-lg border border-color_3 bg-color_2 px-5 py-3 text-sm font-semibold text-color_4 hover:bg-color_3">Open admin area</Link>}
        </div>
      </div>

      <section className="mt-14">
        <div className="flex items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-color_6">Published resources</p><h2 className="mt-2 text-2xl font-bold">Start with something useful</h2></div>
          <span className="text-sm text-color_5">{resources.length} resources</span>
        </div>
        {resources.length ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {resources.map((item) => (
              <article key={item.id} className="rounded-2xl border border-color_3 bg-color_2 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-color_6">{item.type}</p>
                <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                {item.description && <p className="mt-2 text-sm leading-6 text-color_5">{item.description}</p>}
                {item.tags?.length > 0 && <p className="mt-3 text-xs text-color_5">{item.tags.join(" · ")}</p>}
                {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm font-semibold text-color_6 underline">Open resource</a>}
              </article>
            ))}
          </div>
        ) : <p className="mt-5 rounded-xl border border-dashed border-color_3 p-6 text-sm text-color_5">No published resources yet. Check back soon.</p>}
      </section>
    </>
  );
}
