'use client';

// ============================================================================
// CONTENT LIBRARY — PERSONAL LIBRARY
// Shows the signed-in user's private area. Bookmark data comes in a later step.
// ============================================================================

import Link from 'next/link';
import type { AuthUser } from '@/MainApp';

interface MyLibraryPageProps {
  user: AuthUser | null;
  checkingUser: boolean;
}

export function MyLibraryPage({ user, checkingUser }: MyLibraryPageProps) {
  if (checkingUser) {
    return <p className="text-sm text-color_5">Checking your account...</p>;
  }

  if (!user) {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <h1 className="text-2xl font-bold">Sign in to open your library</h1>
        <p className="mt-2 text-sm text-color_5">Your saved resources will live here.</p>
        <Link href="/login?next=%2Fcontent_library%2Fmy-library" className="mt-5 inline-flex rounded-lg bg-color_6 px-4 py-3 text-sm font-semibold text-white">
          Sign in
        </Link>
      </section>
    );
  }

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Personal space</p>
      <h1 className="mt-2 text-3xl font-bold">Welcome, {user.name}.</h1>
      <p className="mt-3 text-sm leading-6 text-color_5">
        This is your private library. We'll add saved resources here after the data layer is ready.
      </p>
    </>
  );
}
