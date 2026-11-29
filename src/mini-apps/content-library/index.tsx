// ============================================================================
// CONTENT LIBRARY — SERVER ENTRY
// Location: src/mini-apps/content-library/index.tsx
// Purpose: Resolve the view, read the session and load first-page data on server.
// Client components receive only safe user and resource props.
// ============================================================================

import { notFound } from "next/navigation";
import { auth } from "@/MainApp/server";
import { getLibraryContent, getAllLibraryContent } from "./features/content/content.queries";
import { getUserBookmarks } from "./features/bookmarks/bookmark.queries";
import { AdminDashboard } from "./features/content/components/admin/AdminDashboard";
import { LibraryHome } from "./features/content/components/public/LibraryHome";
import { MyLibraryPage } from "./features/bookmarks/components/MyLibraryPage";
import { LibraryShell } from "./shared/components/LibraryShell";

export default async function ContentLibraryApp({ slug = [] }: { slug?: string[] }) {
  const route = slug.join("/") || "public";
  if (!["public", "my-library", "admin"].includes(route)) notFound();

  const user = await auth.getCurrentUser();

  if (route === "admin") {
    const resources = user && auth.hasAccess(user.role, "admin") ? await getAllLibraryContent() : [];
    return (
      <LibraryShell user={user}>
        <AdminDashboard user={user} checkingUser={false} resources={resources} />
      </LibraryShell>
    );
  }

  if (route === "my-library") {
    // Keep My Library available even when the optional bookmarks collection
    // is not configured in the active provider. The database test below uses
    // the existing content collection and must not depend on bookmarks.
    const [bookmarks, resources] = user
      ? await Promise.all([
          getUserBookmarks(user.id).catch(() => []),
          getAllLibraryContent(),
        ])
      : [[], []];
    return (
      <LibraryShell user={user}>
        <MyLibraryPage user={user} checkingUser={false} bookmarks={bookmarks} resources={resources} />
      </LibraryShell>
    );
  }

  const resources = await getLibraryContent();
  return (
    <LibraryShell user={user}>
      <LibraryHome user={user} resources={resources} />
    </LibraryShell>
  );
}
