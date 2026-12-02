"use server";

// =============================================================================
// BOOKMARK ACTIONS (Let each reader manage their own saved resources)
// =============================================================================
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { ResourceSchema } from "../../shared/types/content.types";

async function requireReader() {
  const user = await auth.getCurrentUser();

  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to save resources to your library.");
  }

  return user;
}

// Add or remove one published resource without duplicate bookmarks.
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

// Save a reader's current place without changing another account's bookmark.
export async function setBookmarkStatus(
  contentId: string,
  status: "saved" | "reading" | "completed",
) {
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
    await db.update("bookmarks", existing.id, {
      status,
      ...(status === "completed" ? { progressPercent: 100 } : status === "saved" ? { progressPercent: 0 } : {}),
    });
  } else {
    await db.insert("bookmarks", {
      userId: user.id,
      contentId,
      status,
      progressPercent: status === "completed" ? 100 : 0,
    });
  }

  revalidatePath("/content_library");
  revalidatePath("/content_library/my-library");
  revalidatePath("/content_library/resource/" + contentId);
}

// Save the reader’s position so the next visit starts close to the same place.
export async function saveBookmarkProgress(contentId: string, progressPercent: number) {
  const user = await requireReader();
  if (!contentId) throw new Error("Choose a resource first.");
  const progress = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const resourceRow = await db.getById<unknown>("content", contentId);
  const resource = ResourceSchema.safeParse(resourceRow);
  if (!resource.success || !resource.data.isPublished) throw new Error("This resource is no longer available.");
  const bookmarks = await db.getAll<{ id: string; userId: string; contentId: string }>("bookmarks");
  const existing = bookmarks.find((item) => item.userId === user.id && item.contentId === contentId);
  if (existing) {
    await db.update("bookmarks", existing.id, { progressPercent: progress, ...(progress >= 100 ? { status: "completed" } : progress > 0 ? { status: "reading" } : {}) });
  } else if (progress > 0) {
    await db.insert("bookmarks", { userId: user.id, contentId, status: progress >= 100 ? "completed" : "reading", progressPercent: progress });
  }
  revalidatePath("/content_library/my-library");
}

// Change saved progress only when the bookmark belongs to this reader.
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

  await db.update("bookmarks", bookmarkId, {
    status,
    ...(status === "completed" ? { progressPercent: 100 } : status === "saved" ? { progressPercent: 0 } : {}),
  });
  revalidatePath("/content_library/my-library");
}
