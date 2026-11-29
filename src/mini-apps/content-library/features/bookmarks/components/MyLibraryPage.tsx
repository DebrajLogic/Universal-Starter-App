'use client';

// ============================================================================
// CONTENT LIBRARY — PERSONAL LIBRARY
// Location: features/bookmarks/components/MyLibraryPage.tsx
// Purpose: Render the signed-in user's bookmarks supplied by the server.
// ============================================================================

import Link from "next/link";
import type { AuthUser } from "@/MainApp/server";
import type { LibraryResource } from "../../content/content.types";
import type { LibraryBookmark } from "../bookmark.types";

interface MyLibraryPageProps {
  user: AuthUser | null;
  checkingUser: boolean;
  bookmarks: LibraryBookmark[];
  resources: LibraryResource[];
}

export function MyLibraryPage({ user, checkingUser, bookmarks, resources }: MyLibraryPageProps) {
  if (checkingUser) return <p className="text-sm text-color_5">Checking your account...</p>;

  if (!user) {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <h1 className="text-2xl font-bold">Sign in to open your library</h1>
        <p className="mt-2 text-sm text-color_5">Your saved resources will live here.</p>
        <Link href="/login?next=%2Fcontent_library%2Fmy-library" className="mt-5 inline-flex rounded-lg bg-color_6 px-4 py-3 text-sm font-semibold text-white">Sign in</Link>
      </section>
    );
  }

  const saved = bookmarks.map((bookmark) => resources.find((item) => item.id === bookmark.contentId)).filter((item): item is LibraryResource => Boolean(item));

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Personal space</p>
      <h1 className="mt-2 text-3xl font-bold">Welcome, {user.name}.</h1>
      <p className="mt-3 text-sm leading-6 text-color_5">Your saved resources appear here.</p>
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        {saved.map((item) => (
          <article key={item.id} className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-color_6">{item.type}</p>
            <h2 className="mt-2 text-lg font-semibold">{item.title}</h2>
            {item.description && <p className="mt-2 text-sm text-color_5">{item.description}</p>}
            {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm font-semibold text-color_6 underline">Open resource</a>}
          </article>
        ))}
      </section>
      {saved.length === 0 && <p className="mt-6 rounded-xl border border-dashed border-color_3 p-6 text-sm text-color_5">You have not saved any resources yet.</p>}
    </>
  );
}
