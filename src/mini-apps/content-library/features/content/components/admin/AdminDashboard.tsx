'use client';

// ============================================================================
// CONTENT LIBRARY — ADMIN DASHBOARD
// Checks the account role before showing admin tools.
// ============================================================================

import Link from 'next/link';
import type { AuthUser } from '@/MainApp';

interface AdminDashboardProps {
  user: AuthUser | null;
  checkingUser: boolean;
}

export function AdminDashboard({ user, checkingUser }: AdminDashboardProps) {
  if (checkingUser) {
    return <p className="text-sm text-color_5">Checking your account...</p>;
  }

  if (!user) {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <h1 className="text-2xl font-bold">Admin sign-in required</h1>
        <p className="mt-2 text-sm leading-6 text-color_5">Sign in with an admin account to open this area.</p>
        <Link href="/login?next=%2Fcontent_library%2Fadmin" className="mt-5 inline-flex rounded-lg bg-color_6 px-4 py-3 text-sm font-semibold text-white">
          Sign in
        </Link>
      </section>
    );
  }

  if (user.role !== 'admin') {
    return (
      <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-red-500">Access denied</p>
        <h1 className="mt-2 text-2xl font-bold">This area is for admins.</h1>
        <p className="mt-2 text-sm leading-6 text-color_5">You are signed in as {user.email}, with the role "{user.role}".</p>
        <Link href="/content_library" className="mt-5 inline-flex rounded-lg border border-color_3 px-4 py-3 text-sm font-semibold hover:bg-color_3">
          Back to the library
        </Link>
      </section>
    );
  }

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Admin area</p>
      <h1 className="mt-2 text-3xl font-bold">Manage your library</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-color_5">
        This is your admin workspace. We'll add resource forms, categories, and publishing tools here.
      </p>
      <div className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-6">
        <p className="text-sm font-semibold">Signed-in admin</p>
        <p className="mt-1 text-sm text-color_5">{user.name} · {user.email}</p>
        <p className="mt-4 inline-flex rounded-full border border-color_3 px-3 py-1 text-xs font-semibold uppercase">{user.role}</p>
      </div>
    </>
  );
}
