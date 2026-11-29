// ============================================================================
// CONTENT LIBRARY — BOOKMARK QUERIES
// Location: features/bookmarks/bookmark.queries.ts
// Purpose: Read only the signed-in user's bookmarks.
// ============================================================================

import "server-only";
import { db } from "@/MainApp/server";
import type { LibraryBookmark } from "./bookmark.types";

export async function getUserBookmarks(userId: string): Promise<LibraryBookmark[]> {
  const rows = await db.bookmarks.get<LibraryBookmark>();
  return rows.filter((bookmark) => bookmark.userId === userId);
}
