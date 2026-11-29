// ============================================================================
// CONTENT LIBRARY — SERVER ENTRY
// Resolves routes and role access before loading each full-screen view.
// ============================================================================

import { notFound } from "next/navigation";
import { auth } from "@/MainApp/server";
import type { AuthUser } from "@/MainApp/server";
import { getLibraryContent, getAllLibraryContent } from "./features/content/content.queries";
import { getLibraryReviews } from "./features/reviews/review.queries";
import { getUserBookmarks } from "./features/bookmarks/bookmark.queries";
import { PublicHomeView } from "./views/public/PublicHomeView";
import { MyBookmarksView } from "./views/user/MyBookmarksView";
import { AdminDashboardView } from "./views/admin/AdminDashboardView";
import { LibraryShell } from "./shared/components/LibraryShell";

type RequiredRole = "public" | "user" | "admin";
type ViewName = "public" | "user" | "admin";

const ROUTES: Record<string, { requiredRole: RequiredRole; view: ViewName }> = {
  public: { requiredRole: "public", view: "public" },
  "my-library": { requiredRole: "user", view: "user" },
  admin: { requiredRole: "admin", view: "admin" },
};

export default async function ContentLibraryApp({ slug = [] }: { slug?: string[] }) {
  const route = slug.join("/") || "public";
  const routeConfig = ROUTES[route];
  if (!routeConfig) notFound();

  const user: AuthUser | null = await auth.getCurrentUser();
  // MainApp's role hierarchy lets admins inherit every user-level route.
  const hasAccess = auth.hasAccess(user?.role, routeConfig.requiredRole);

  if (routeConfig.view === "public") {
    const [resources, reviews] = await Promise.all([
      getLibraryContent(),
      getLibraryReviews().catch(() => []),
    ]);
    return (
      <LibraryShell user={user}>
        <PublicHomeView user={user} resources={resources} reviews={reviews} />
      </LibraryShell>
    );
  }

  if (routeConfig.view === "user") {
    const [bookmarks, resources] = hasAccess && user
      ? await Promise.all([
          getUserBookmarks(user.id).catch(() => []),
          getAllLibraryContent(),
        ])
      : [[], []];

    return (
      <LibraryShell user={user}>
        <MyBookmarksView user={user} checkingUser={false} bookmarks={bookmarks} resources={resources} hasAccess={hasAccess} />
      </LibraryShell>
    );
  }

  const resources = hasAccess ? await getAllLibraryContent() : [];
  return (
    <LibraryShell user={user}>
      <AdminDashboardView user={user} checkingUser={false} resources={resources} />
    </LibraryShell>
  );
}
