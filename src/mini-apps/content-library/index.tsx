'use client';

// ============================================================================
// CONTENT LIBRARY — MINI-APP ENTRY
// Matches the mini-app's internal URL and selects the correct feature view.
// ============================================================================

import { notFound } from 'next/navigation';
import { AdminDashboard } from './features/content/components/admin/AdminDashboard';
import { LibraryHome } from './features/content/components/public/LibraryHome';
import { MyLibraryPage } from './features/bookmarks/components/MyLibraryPage';
import { LibraryShell } from './shared/components/LibraryShell';
import { useLibraryUser } from './shared/hooks/useLibraryUser';
import { auth } from '@/MainApp';

export default function ContentLibraryApp({ slug = [] }: { slug?: string[] }) {
  const { user, checkingUser, setUser } = useLibraryUser();
  const route = slug.join('/') || 'public';

  async function handleSignOut() {
    await auth.signOut();
    setUser(null);
    window.dispatchEvent(new Event('usa-auth-change'));
  }

  if (!['public', 'my-library', 'admin'].includes(route)) {
    notFound();
  }

  if (route === 'admin') {
    return (
      <LibraryShell user={user} onSignOut={handleSignOut}>
        <AdminDashboard user={user} checkingUser={checkingUser} />
      </LibraryShell>
    );
  }

  if (route === 'my-library') {
    return (
      <LibraryShell user={user} onSignOut={handleSignOut}>
        <MyLibraryPage user={user} checkingUser={checkingUser} />
      </LibraryShell>
    );
  }

  return (
    <LibraryShell user={user} onSignOut={handleSignOut}>
      <LibraryHome user={user} />
    </LibraryShell>
  );
}
