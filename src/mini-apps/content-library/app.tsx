'use client';

import Link from 'next/link';
import { Header, Footer } from '@/MainApp';

// ============================================================================
// CONTENT LIBRARY MINI-APP
// This first step creates the app shell. Auth and database features come next.
// ============================================================================
export default function ContentLibraryApp({ slug = [] }: { slug?: string[] }) {
  const activePath = slug.length ? `/${slug.join('/')}` : '/';

  return (
    <div className="flex min-h-screen flex-col bg-color_1 text-color_4">
      <Header
        brandName="Content Library"
        brandHref="/content_library"
        navItems={[
          { label: 'Library', href: '/content_library' },
          { label: 'All Apps', href: '/' },
        ]}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-color_6">
            Your personal resource hub
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-color_4">
            Keep your useful stuff in one place.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-color_5">
            Save articles, links, videos, notes, and files. Add a title, choose a category,
            and keep everything easy to find.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/content_library"
              className="rounded-lg bg-color_6 px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Open my library
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-color_3 bg-color_2 px-5 py-3 text-sm font-semibold text-color_4 transition hover:bg-color_3"
            >
              Back to all apps
            </Link>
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

        <p className="mt-10 text-xs text-color_5">Current route: {activePath}</p>
      </main>

      <Footer appName="Content Library" />
    </div>
  );
}
