"use server";

// =============================================================================
// CONTENT ACTIONS (Only admins can publish or change library resources)
// =============================================================================
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import {
  ResourceInputSchema,
  ResourceUpdateSchema,
} from "../../shared/types/content.types";

// Keep drafts and published resources safe from public edits.
async function requireAdmin() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "admin")) {
    throw new Error("Only a library admin can manage resources.");
  }
  return user;
}

// Turn a title into a clean URL name that is easy to share.
function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Refresh every screen that can show a changed resource.
function refreshLibrary() {
  revalidatePath("/content_library");
  revalidatePath("/content_library/explore");
  revalidatePath("/content_library/admin");
  revalidatePath("/content_library/admin/content");
}

// Validate and save a new resource as a draft or published item.
export async function createResource(data: unknown) {
  const user = await requireAdmin();
  const parsed = ResourceInputSchema.safeParse(data);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);

  const slug = makeSlug(parsed.data.slug || parsed.data.title);
  const result = await db.insert("content", {
    ...parsed.data,
    slug,
    createdBy: user.id,
    authorName: parsed.data.authorName || user.name,
  });

  refreshLibrary();
  return result;
}

// Update only fields the editor is allowed to change.
export async function updateResource(id: string, data: unknown) {
  const user = await requireAdmin();
  if (!id) throw new Error("Choose a resource first.");

  const parsed = ResourceUpdateSchema.safeParse(data);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);

  const previous = await db.getById<{ id: string } & Record<string, unknown>>("content", id);
  if (previous) {
    await db.insert("content_revisions", {
      contentId: id,
      savedBy: user.id,
      snapshot: previous,
      savedAt: new Date().toISOString(),
    });
  }

  const result = await db.update("content", id, {
    ...parsed.data,
    ...(parsed.data.title
      ? { slug: makeSlug(parsed.data.slug || parsed.data.title) }
      : {}),
    updated_at: new Date().toISOString(),
  });

  refreshLibrary();
  revalidatePath("/content_library/resource/" + id);
  return result;
}

// Remove related personal records before removing the resource itself.
export async function deleteResource(id: string) {
  await requireAdmin();
  if (!id) throw new Error("Choose a resource first.");

  const [bookmarks, notes, reviews, collections, revisions] = await Promise.all([
    db.getAll<{ id: string; contentId?: string }>("bookmarks").catch(() => []),
    db.getAll<{ id: string; contentId?: string }>("notes").catch(() => []),
    db.getAll<{ id: string; contentId?: string }>("reviews").catch(() => []),
    db.getAll<{ id: string; contentIds?: string[] }>("collections").catch(() => []),
    db.getAll<{ id: string; contentId?: string }>("content_revisions").catch(() => []),
  ]);

  await Promise.all([
    ...bookmarks.filter((item) => item.contentId === id).map((item) =>
      db.remove("bookmarks", item.id),
    ),
    ...notes.filter((item) => item.contentId === id).map((item) =>
      db.remove("notes", item.id),
    ),
    ...reviews.filter((item) => item.contentId === id).map((item) =>
      db.remove("reviews", item.id),
    ),
    ...revisions.filter((item) => item.contentId === id).map((item) =>
      db.remove("content_revisions", item.id),
    ),
    ...collections.filter((item) => item.contentIds?.includes(id)).map((item) =>
      db.update("collections", item.id, {
        contentIds: item.contentIds?.filter((contentId) => contentId !== id) || [],
      }),
    ),
  ]);

  await db.remove("content", id);
  refreshLibrary();
}
