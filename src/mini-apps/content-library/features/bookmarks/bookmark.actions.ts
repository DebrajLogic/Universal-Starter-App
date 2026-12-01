"use server";

// =============================================================================
// BOOKMARK ACTIONS (Let each reader manage their own saved resources)
// =============================================================================
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { ResourceSchema } from "../content/content.types";

async function requireReader() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to save resources to your library.");
  }
  return user;
}

// Add or remove one published resource without creating duplicate bookmarks.
export async function toggleBookmark(contentId: string) {
  const user = await requireReader();
  if (!contentId) throw new Error("Choose a resource first.");

  const resourceRow = await db.getById<unknown>("content", contentId);
  const resource = ResourceSchema.safeParse(resourceRow);
  if (!resource.success || !resource.data.isPublished) {
    throw new Error("This resource is no longer available.");
  }

  const bookmarks = await db.getAll<{
    id: string;
    userId: string;
    contentId: string;
  }>("bookmarks");
  const existing = bookmarks.find(
    (item) => item.userId === user.id && item.contentId === contentId,
  );

  if (existing) {
    await db.remove("bookmarks", existing.id);
  } else {
    await db.insert("bookmarks", {
      userId: user.id,
      contentId,
      status: "saved",
    });
  }

  revalidatePath("/content_library");
  revalidatePath("/content_library/my-library");
}

// Change a saved item's progress without changing who owns it.
export async function updateBookmarkStatus(
  bookmarkId: string,
  status: "saved" | "reading" | "completed",
) {
  const user = await requireReader();
  const bookmark = await db.getById<{
    id: string;
    userId: string;
  }>("bookmarks", bookmarkId);

  if (!bookmark || bookmark.userId !== user.id) {
    throw new Error("This saved item does not belong to your account.");
  }

  await db.update("bookmarks", bookmarkId, { status });
  revalidatePath("/content_library/my-library");
}
