'use client';

// ============================================================================
// CONTENT LIBRARY — PUBLIC HOME
// Anyone can visit this page, with or without an account.
// ============================================================================

import Link from 'next/link';
import type { AuthUser } from '@/MainApp';

export function LibraryHome({ user }: { user: AuthUser | null }) {
  return (
    <>
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-color_6">Your personal resource hub</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-color_4">Keep your useful stuff in one place.</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-color_5">
          Save articles, links, videos, notes, and files. Add a title, choose a category,
          and keep everything easy to find.
        </p>
        {user && (
          <p className="mt-5 rounded-lg border border-color_3 bg-color_2 px-4 py-3 text-sm">
            Signed in as <strong>{user.name}</strong>. Your account role is <strong>{user.role}</strong>.
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/content_library/my-library" className="rounded-lg bg-color_6 px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
            Open my library
          </Link>
          {user?.role === 'admin' && (
            <Link href="/content_library/admin" className="rounded-lg border border-color_3 bg-color_2 px-5 py-3 text-sm font-semibold text-color_4 hover:bg-color_3">
              Open admin area
            </Link>
          )}
        </div>
      </div>

      <section className="mt-14 grid gap-4 md:grid-cols-3">
        {[
          { number: '01', title: 'Add anything', description: 'Save a link, article, video, note, or file.' },
          { number: '02', title: 'Keep it tidy', description: 'Group resources with categories and tags.' },
          { number: '03', title: 'Find it fast', description: 'Search your saved items when you need them.' },
        ].map((item) => (
          <article key={item.number} className="rounded-2xl border border-color_3 bg-color_2 p-6">
            <p className="text-xs font-bold tracking-widest text-color_6">{item.number}</p>
            <h2 className="mt-5 text-lg font-semibold text-color_4">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-color_5">{item.description}</p>
          </article>
        ))}
      </section>
    </>
  );
}
