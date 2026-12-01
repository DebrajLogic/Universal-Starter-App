import "server-only";

// =============================================================================
// CONTENT QUERIES (Load clean resource data for each page)
// =============================================================================
import { db } from "@/MainApp/server";
import { ResourceSchema, type LibraryResource } from "./content.types";

// Skip old or damaged rows instead of letting one bad record break the library.
function normalizeResources(rows: unknown[]): LibraryResource[] {
  return rows.flatMap((row) => {
    const parsed = ResourceSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

// Public pages only show resources that an admin has published.
export async function getPublishedResources(): Promise<LibraryResource[]> {
  const rows = await db.getAll<unknown>("content");
  return normalizeResources(rows)
    .filter((resource) => resource.isPublished)
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

// Admin pages need drafts too, so editors can finish unfinished work.
export async function getAllResources(): Promise<LibraryResource[]> {
  const rows = await db.getAll<unknown>("content");
  return normalizeResources(rows)
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
}

// Resource detail pages never expose drafts to public visitors.
export async function getResourceById(
  id: string,
): Promise<LibraryResource | null> {
  if (!id) return null;

  const row = await db.getById<unknown>("content", id);
  const parsed = ResourceSchema.safeParse(row);

  return parsed.success && parsed.data.isPublished ? parsed.data : null;
}
