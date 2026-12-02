import "server-only";

// =============================================================================
// BOOKMARK QUERIES (Build the signed-in reader's personal library)
// =============================================================================
import { auth, db } from "@/MainApp/server";
import { ResourceSchema, type LibraryResource } from "../../shared/types/content.types";

export type LibraryBookmark = {
  id: string;
  userId: string;
  contentId: string;
  status: "saved" | "reading" | "completed";
  progressPercent: number;
  created_at?: string;
};

// Read a reader's saved items once so pages can reuse their status.
export async function getUserBookmarks(
  userId: string,
): Promise<LibraryBookmark[]> {
  if (!userId) return [];

  const rows = await db.getAll<unknown>("bookmarks");

  return rows.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;

    if (
      item.userId !== userId ||
      typeof item.id !== "string" ||
      typeof item.contentId !== "string"
    ) {
      return [];
    }

    const status = ["reading", "completed"].includes(String(item.status))
      ? item.status as LibraryBookmark["status"]
      : "saved";

    return [{
      id: item.id,
      userId,
      contentId: item.contentId,
      status,
      progressPercent: typeof item.progressPercent === "number" ? Math.max(0, Math.min(100, Math.round(item.progressPercent))) : 0,
      created_at: typeof item.created_at === "string"
        ? item.created_at
        : undefined,
    }];
  });
}

// Keep the small ID helper for pages that only need saved-state checks.
export async function getUserBookmarkIds(userId: string): Promise<string[]> {
  const bookmarks = await getUserBookmarks(userId);
  return bookmarks.map((item) => item.contentId);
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

  const [bookmarks, rawResources] = await Promise.all([
    getUserBookmarks(user.id),
    db.getAll<unknown>("content"),
  ]);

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
