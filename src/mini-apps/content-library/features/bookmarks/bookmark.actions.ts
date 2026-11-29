"use server";

// ============================================================================
// CONTENT LIBRARY — BOOKMARK SERVER ACTIONS
// Location: features/bookmarks/bookmark.actions.ts
// Purpose: Let signed-in users manage only their own bookmarks.
// ============================================================================

import { revalidatePath } from "next/cache";
import { auth, db, services } from "@/MainApp/server";
import type { LibraryBookmark } from "./bookmark.types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !services.access.hasAccess(user.role, "user")) throw new Error("Sign in to save bookmarks.");
  return user;
}

export async function addBookmark(contentId: string) {
  const user = await requireUser();
  const content = await db.content.getById(contentId);
  if (!content) throw new Error("This resource no longer exists.");
  const existing = (await db.bookmarks.get<LibraryBookmark>()).find(
    (bookmark) => bookmark.userId === user.id && bookmark.contentId === contentId
  );
  if (existing) return existing;
  const bookmark = await db.bookmarks.create<LibraryBookmark>({ userId: user.id, contentId });
  revalidatePath("/content-library");
  revalidatePath("/content_library");
  return bookmark;
}

export async function removeBookmark(bookmarkId: string) {
  const user = await requireUser();
  const bookmark = await db.bookmarks.getById<LibraryBookmark>(bookmarkId);
  if (!bookmark || bookmark.userId !== user.id) throw new Error("Bookmark not found.");
  await db.bookmarks.delete(bookmarkId);
  revalidatePath("/content-library");
  revalidatePath("/content_library");
}
