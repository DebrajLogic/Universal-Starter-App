'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Header, Footer, auth, type AuthUser } from '@/MainApp';

// ============================================================================
// CONTENT LIBRARY — AUTHENTICATION
// Ask MainApp Auth who is signed in. The mini-app does not read auth storage
// directly and does not depend on a specific auth provider.
// ============================================================================
function useLibraryUser() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingUser, setCheckingUser] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const currentUser = await auth.getCurrentUser();
        if (active) setUser(currentUser);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setCheckingUser(false);
      }
    }

    void loadUser();

    const refreshUser = () => {
      void loadUser();
    };

    window.addEventListener('usa-auth-change', refreshUser);
    window.addEventListener('storage', refreshUser);

    return () => {
      active = false;
      window.removeEventListener('usa-auth-change', refreshUser);
      window.removeEventListener('storage', refreshUser);
    };
  }, []);

  return { user, checkingUser, setUser };
}

// ============================================================================
// CONTENT LIBRARY MINI-APP
// Public pages stay open. The user and admin areas check the current account.
// ============================================================================
export default function ContentLibraryApp({ slug = [] }: { slug?: string[] }) {
  const activePath = slug.length ? slug.join('/') : '';
  const { user, checkingUser, setUser } = useLibraryUser();
  const isAdminPage = activePath === 'admin';
  const isUserPage = activePath === 'my-library';

  async function handleSignOut() {
    await auth.signOut();
    setUser(null);
    window.dispatchEvent(new Event('usa-auth-change'));
  }

  const accountLinks = user ? (
    <div className="flex items-center gap-3">
      <span className="hidden text-xs text-color_5 sm:inline">
        {user.name} · {user.role}
      </span>
      <button
        type="button"
        onClick={() => void handleSignOut()}
        className="rounded-lg border border-color_3 px-3 py-2 text-sm font-semibold text-color_4 hover:bg-color_3"
      >
        Sign out
      </button>
    </div>
  ) : (
    <div className="flex items-center gap-3">
      <Link href="/login?next=%2Fcontent_library" className="text-sm font-semibold text-color_5 hover:text-color_4">
        Sign in
      </Link>
      <Link href="/register?next=%2Fcontent_library" className="rounded-lg bg-color_6 px-3 py-2 text-sm font-semibold text-white hover:opacity-90">
        Create account
      </Link>
    </div>
  );

  function PageFrame({ children }: { children: React.ReactNode }) {
    return (
      <div className="flex min-h-screen flex-col bg-color_1 text-color_4">
        <Header
          brandName="Content Library"
          brandHref="/content_library"
          navItems={[
            { label: 'Library', href: '/content_library' },
            ...(user ? [{ label: 'My Library', href: '/content_library/my-library' }] : []),
            ...(user?.role === 'admin' ? [{ label: 'Admin', href: '/content_library/admin' }] : []),
          ]}
          rightSlot={accountLinks}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">{children}</main>
        <Footer appName="Content Library" />
      </div>
    );
  }

  // ==========================================================================
  // ADMIN AREA
  // A signed-in account is not enough. The role must also be "admin".
  // ==========================================================================
  if (isAdminPage) {
    if (checkingUser) {
      return <PageFrame><p className="text-sm text-color_5">Checking your account...</p></PageFrame>;
    }
    if (!user) {
      return (
        <PageFrame>
          <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
            <h1 className="text-2xl font-bold">Admin sign-in required</h1>
            <p className="mt-2 text-sm leading-6 text-color_5">Sign in with an admin account to open this area.</p>
            <Link href="/login?next=%2Fcontent_library%2Fadmin" className="mt-5 inline-flex rounded-lg bg-color_6 px-4 py-3 text-sm font-semibold text-white">
              Sign in
            </Link>
          </section>
        </PageFrame>
      );
    }
    if (user.role !== 'admin') {
      return (
        <PageFrame>
          <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-red-500">Access denied</p>
            <h1 className="mt-2 text-2xl font-bold">This area is for admins.</h1>
            <p className="mt-2 text-sm leading-6 text-color_5">You are signed in as {user.email}, with the role "{user.role}".</p>
            <Link href="/content_library" className="mt-5 inline-flex rounded-lg border border-color_3 px-4 py-3 text-sm font-semibold hover:bg-color_3">
              Back to the library
            </Link>
          </section>
        </PageFrame>
      );
    }

    return (
      <PageFrame>
        <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Admin area</p>
        <h1 className="mt-2 text-3xl font-bold">Manage your library</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-color_5">
          You're signed in as an admin. In the next steps, this is where we'll add resources,
          edit entries, manage categories, and publish content.
        </p>
        <div className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-6">
          <p className="text-sm font-semibold">Signed-in admin</p>
          <p className="mt-1 text-sm text-color_5">{user.name} · {user.email}</p>
          <p className="mt-4 inline-flex rounded-full border border-color_3 px-3 py-1 text-xs font-semibold uppercase">{user.role}</p>
        </div>
      </PageFrame>
    );
  }

  // ==========================================================================
  // USER AREA
  // Only signed-in accounts can open their personal library page.
  // ==========================================================================
  if (isUserPage) {
    if (checkingUser) {
      return <PageFrame><p className="text-sm text-color_5">Checking your account...</p></PageFrame>;
    }
    if (!user) {
      return (
        <PageFrame>
          <section className="max-w-xl rounded-2xl border border-color_3 bg-color_2 p-7">
            <h1 className="text-2xl font-bold">Sign in to open your library</h1>
            <p className="mt-2 text-sm text-color_5">Your saved resources will live here.</p>
            <Link href="/login?next=%2Fcontent_library%2Fmy-library" className="mt-5 inline-flex rounded-lg bg-color_6 px-4 py-3 text-sm font-semibold text-white">
              Sign in
            </Link>
          </section>
        </PageFrame>
      );
    }

    return (
      <PageFrame>
        <p className="text-xs font-semibold uppercase tracking-widest text-color_6">Personal space</p>
        <h1 className="mt-2 text-3xl font-bold">Welcome, {user.name}.</h1>
        <p className="mt-3 text-sm leading-6 text-color_5">This is your private library. We'll add saved resources here after connecting the database.</p>
      </PageFrame>
    );
  }

  // ==========================================================================
  // PUBLIC LIBRARY HOME
  // Anyone can visit this page, whether they are signed in or not.
  // ==========================================================================
  return (
    <PageFrame>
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
    </PageFrame>
  );
}
