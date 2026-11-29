'use client';

import Link from "next/link";
import type { AuthUser } from "@/MainApp/server";
import type { LibraryResource } from "../../features/content/content.types";
import type { LibraryBookmark } from "../../features/bookmarks/bookmark.types";
import { BookmarkedContentCard } from "../../features/bookmarks/components/BookmarkedContentCard";

interface MyBookmarksViewProps {
  user: AuthUser | null;
  checkingUser: boolean;
  bookmarks: LibraryBookmark[];
  resources: LibraryResource[];
  hasAccess: boolean;
}

export function MyBookmarksView({ user, checkingUser, bookmarks, resources, hasAccess }: MyBookmarksViewProps) {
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

  if (!hasAccess) {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-red-500">Access denied</p>
        <h1 className="mt-2 text-2xl font-bold">This area is for signed-in users.</h1>
        <p className="mt-2 text-sm leading-6 text-color_5">Your current account role is "{user.role}".</p>
        <Link href="/content_library" className="mt-5 inline-flex rounded-lg border border-color_3 px-4 py-3 text-sm font-semibold hover:bg-color_3">Back to the library</Link>
      </section>
    );
  }

  const saved = bookmarks
    .map((bookmark) => resources.find((item) => item.id === bookmark.contentId))
    .filter((item): item is LibraryResource => Boolean(item));

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Personal space</p>
      <h1 className="mt-2 text-3xl font-bold">Welcome, {user.name}.</h1>
      <p className="mt-3 text-sm leading-6 text-color_5">Your saved resources appear here.</p>
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        {saved.map((item) => <BookmarkedContentCard key={item.id} item={item} />)}
      </section>
      {saved.length === 0 && <p className="mt-6 rounded-xl border border-dashed border-color_3 p-6 text-sm text-color_5">You have not saved any resources yet.</p>}
    </>
  );
}
