// =============================================================================
// INDEX APP ENTRY (Route each visitor to the right library workspace)
// =============================================================================
import { notFound, redirect } from "next/navigation";
import { auth, db } from "@/MainApp/server";
import type { AuthUser } from "@/MainApp";
import { LibraryShell } from "./shared/components/LibraryShell";
import { AdminNav } from "./shared/components/AdminNav";
import { ExploreView } from "./views/public/explore/ExploreView";
import { ResourceDetailView } from "./views/public/resource-detail/ResourceDetailView";
import { MyLibraryView } from "./views/user/my-library/MyLibraryView";
import { CollectionsView } from "./views/user/collections/CollectionsView";
import { AdminDashboardView } from "./views/admin/overview/AdminDashboardView";
import { ContentManagerView } from "./views/admin/resources/ContentManagerView";
import { ResourceEditorView } from "./views/admin/resources/editor/ResourceEditorView";
import { CategoryManagerView } from "./views/admin/categories/CategoryManagerView";
import { ReviewManagerView } from "./views/admin/reviews/ReviewManagerView";
import {
  getPublishedResources,
  getAllResources,
  getResourceById,
  getResourceRevisions,
} from "./features/content/server";
import {
  getUserLibrary,
  getUserBookmarks,
} from "./features/bookmarks/bookmark.queries";
import {
  getPublicReviews,
  getAllReviews,
} from "./features/reviews/review.queries";

// The route table keeps every page's access level clear and predictable.
type RequiredRole = "public" | "user" | "admin";
const routeRoles: Record<string, RequiredRole> = {
  explore: "public",
  public: "public",
  "my-library": "user",
  "my-library/collections": "user",
  admin: "admin",
  "admin/content": "admin",
  "admin/content/new": "admin",
  "admin/categories": "admin",
  "admin/reviews": "admin",
};

// Keep one safe read helper so a missing category collection never breaks Explore.
async function getCategories(): Promise<Array<{
  id: string;
  name: string;
  description: string;
  color: string;
}>> {
  const rows = await db.getAll<unknown>("categories").catch(() => []);
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;
    if (typeof item.id !== "string" || typeof item.name !== "string") return [];
    return [{
      id: item.id,
      name: item.name,
      description: typeof item.description === "string" ? item.description : "",
      color: typeof item.color === "string" ? item.color : "indigo",
    }];
  });
}

// Use the current category name so renames appear on every resource card.
function addCategoryNames<T extends {
  categoryId?: string;
  categoryName?: string;
}>(resources: T[], categories: Array<{ id: string; name: string }>): T[] {
  const names = new Map(categories.map((item) => [item.id, item.name]));
  return resources.map((resource) => ({
    ...resource,
    categoryName: names.get(resource.categoryId || "") || resource.categoryName || "",
  }));
}

// Load the correct page once on the server, then pass its data to the view.
export default async function ContentLibraryApp({
  slug = [],
}: {
  slug?: string[];
}) {
  const route = slug.join("/") || "explore";
  const isResourceRoute = slug[0] === "resource" && Boolean(slug[1]);
  const isEditRoute =
    slug[0] === "admin" &&
    slug[1] === "content" &&
    Boolean(slug[2]) &&
    slug[2] !== "new";
  const roleRoute = isResourceRoute
    ? "explore"
    : isEditRoute
      ? "admin/content"
      : route;
  const requiredRole = routeRoles[roleRoute];

  if (!requiredRole) notFound();

  const user: AuthUser | null = await auth.getCurrentUser();
  const canEditResources = auth.hasAccess(user?.role, "admin");

  // Send signed-out readers to sign in before opening private workspaces.
  if (requiredRole !== "public" && !auth.hasAccess(user?.role, requiredRole)) {
    if (!user) {
      redirect("/login?next=%2Fcontent_library%2F" + route);
    }
    notFound();
  }

  if (route === "explore" || route === "public") {
    const [rawResources, reviews, categories, bookmarks] = await Promise.all([
      getPublishedResources(),
      getPublicReviews().catch(() => []),
      getCategories(),
      user ? getUserBookmarks(user.id) : Promise.resolve([]),
    ]);
    const resources = addCategoryNames(rawResources, categories);
    const resourceMap = new Map(resources.map((item) => [item.id, item]));
    const readingItems = bookmarks.flatMap((bookmark) => {
      const resource = resourceMap.get(bookmark.contentId);

      return bookmark.status === "reading" && resource
        ? [{ bookmark, resource }]
        : [];
    });

    return (
      <LibraryShell user={user}>
        <ExploreView
          user={user}
          canEditResources={canEditResources}
          resources={resources}
          reviews={reviews}
          categories={categories}
          savedIds={bookmarks.map((item) => item.contentId)}
          readingItems={readingItems}
        />
      </LibraryShell>
    );
  }

  if (isResourceRoute) {
    const resource = await getResourceById(slug[1]);
    if (!resource) notFound();

    const [reviews, bookmarks, notes, rawResources, categories] = await Promise.all([
      getPublicReviews(resource.id, user?.id).catch(() => []),
      user ? getUserBookmarks(user.id) : Promise.resolve([]),
      user
        ? db.getAll<{
            id: string;
            userId: string;
            contentId: string;
            body: string;
          }>("notes").catch(() => [])
        : Promise.resolve([]),
      getPublishedResources(),
      getCategories(),
    ]);
    const ownNote = notes.find(
      (item) => item.userId === user?.id && item.contentId === resource.id,
    )?.body || "";
    const hasReviewed = reviews.some((item) => item.userId === user?.id);

    return (
      <LibraryShell user={user} currentLabel={resource.title}>
        <ResourceDetailView
          resource={resource}
          user={user}
          canEditResources={canEditResources}
          bookmarkStatus={
            bookmarks.find((item) => item.contentId === resource.id)?.status || null
          }
          initialProgressPercent={bookmarks.find((item) => item.contentId === resource.id)?.progressPercent || 0}
          savedIds={bookmarks.map((item) => item.contentId)}
          resources={addCategoryNames(rawResources, categories)}
          reviews={reviews}
          ownNote={ownNote}
          hasReviewed={hasReviewed}
        />
      </LibraryShell>
    );
  }

  if (route === "my-library") {
    const library = await getUserLibrary();
    return (
      <LibraryShell user={user} currentLabel="My Library">
        <MyLibraryView
          bookmarks={library.bookmarks}
          resources={library.resources}
        />
      </LibraryShell>
    );
  }

  if (route === "my-library/collections") {
    const [library, rawCollections] = await Promise.all([
      getUserLibrary(),
      db.getAll<unknown>("collections").catch(() => []),
    ]);
    const collections = rawCollections.flatMap((row) => {
      if (!row || typeof row !== "object") return [];
      const item = row as Record<string, unknown>;
      if (
        item.userId !== user?.id ||
        typeof item.id !== "string" ||
        typeof item.name !== "string"
      ) {
        return [];
      }
      return [{
        id: item.id,
        name: item.name,
        description: typeof item.description === "string" ? item.description : "",
        contentIds: Array.isArray(item.contentIds)
          ? item.contentIds.filter((id): id is string => typeof id === "string")
          : [],
      }];
    });

    return (
      <LibraryShell user={user} currentLabel="Collections">
        <CollectionsView
          collections={collections}
          resources={library.resources}
        />
      </LibraryShell>
    );
  }

  if (
    route === "admin" ||
    route === "admin/content" ||
    route === "admin/content/new" ||
    isEditRoute
  ) {
    const [rawResources, reviews, categories, revisions] = await Promise.all([
      getAllResources(),
      route === "admin" ? getAllReviews().catch(() => []) : Promise.resolve([]),
      getCategories(),
      isEditRoute ? getResourceRevisions(slug[2]) : Promise.resolve([]),
    ]);
    const resources = addCategoryNames(rawResources, categories);
    const active = route === "admin" ? "Overview" : "Resources";
    const editorResource = isEditRoute
      ? resources.find((item) => item.id === slug[2])
      : undefined;
    const currentLabel = route === "admin"
      ? "Overview"
      : isEditRoute
        ? "Edit: " + (editorResource?.title || "Resource")
        : route === "admin/content/new"
          ? "New Resource"
          : "Resources";

    if (isEditRoute && !resources.some((item) => item.id === slug[2])) {
      notFound();
    }

    return (
      <LibraryShell user={user} currentLabel={currentLabel}>
        <AdminNav active={active} />
        {route === "admin" ? (
          <AdminDashboardView
            resources={resources}
            reviews={reviews}
            categoryCount={categories.length}
          />
        ) : route === "admin/content/new" || isEditRoute ? (
          <ResourceEditorView
            resource={isEditRoute
              ? resources.find((item) => item.id === slug[2])
              : undefined}
            categories={categories}
            revisions={revisions}
            availableTags={[...new Set(resources.flatMap((item) => item.tags))]}
          />
        ) : (
          <ContentManagerView resources={resources} />
        )}
      </LibraryShell>
    );
  }

  if (route === "admin/categories") {
    const [categories, rawResources] = await Promise.all([
      getCategories(),
      getAllResources(),
    ]);
    const resources = addCategoryNames(rawResources, categories);
    const resourceCounts = resources.reduce<Record<string, number>>(
      (counts, item) => {
        if (item.categoryId) {
          counts[item.categoryId] = (counts[item.categoryId] || 0) + 1;
        }
        return counts;
      },
      {},
    );

    return (
      <LibraryShell user={user} currentLabel="Categories">
        <AdminNav active="Categories" />
        <CategoryManagerView
          categories={categories}
          resourceCounts={resourceCounts}
        />
      </LibraryShell>
    );
  }

  if (route === "admin/reviews") {
    const [reviews, rawResources] = await Promise.all([
      getAllReviews(),
      getAllResources(),
    ]);
    const resourceTitles = Object.fromEntries(
      rawResources.map((item) => [item.id, item.title]),
    );

    return (
      <LibraryShell user={user} currentLabel="Reviews">
        <AdminNav active="Reviews" />
        <ReviewManagerView
          reviews={reviews}
          resourceTitles={resourceTitles}
        />
      </LibraryShell>
    );
  }

  notFound();
}
