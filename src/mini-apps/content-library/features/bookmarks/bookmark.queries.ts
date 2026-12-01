import "server-only";

// =============================================================================
// BOOKMARK QUERIES (Build the signed-in user's personal library)
// =============================================================================
import { auth, db } from "@/MainApp/server";
import { ResourceSchema, type LibraryResource } from "../content/content.types";

export type LibraryBookmark = {
  id: string;
  userId: string;
  contentId: string;
  status: "saved" | "reading" | "completed";
  created_at?: string;
};

// Read only the bookmark IDs needed by public cards and detail pages.
export async function getUserBookmarkIds(userId: string): Promise<string[]> {
  if (!userId) return [];

  const rows = await db.getAll<{
    id: string;
    userId: string;
    contentId: string;
  }>("bookmarks");

  return rows
    .filter((item) => item.userId === userId)
    .map((item) => item.contentId);
}

// Load saved resources and their progress for the reader's private library.
export async function getUserLibrary(): Promise<{
  bookmarks: LibraryBookmark[];
  resources: LibraryResource[];
}> {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    return { bookmarks: [], resources: [] };
  }

  const [rawBookmarks, rawResources] = await Promise.all([
    db.getAll<unknown>("bookmarks"),
    db.getAll<unknown>("content"),
  ]);

  const bookmarks = rawBookmarks.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;
    if (item.userId !== user.id || typeof item.id !== "string") return [];
    if (typeof item.contentId !== "string") return [];
    const status = ["reading", "completed"].includes(String(item.status))
      ? item.status as LibraryBookmark["status"]
      : "saved";
    return [{ id: item.id, userId: user.id, contentId: item.contentId, status }];
  });

  const resources = rawResources.flatMap((row) => {
    const parsed = ResourceSchema.safeParse(row);
    return parsed.success && parsed.data.isPublished ? [parsed.data] : [];
  });

  return {
    bookmarks,
    resources: resources.filter((resource) =>
      bookmarks.some((bookmark) => bookmark.contentId === resource.id),
    ),
  };
}
