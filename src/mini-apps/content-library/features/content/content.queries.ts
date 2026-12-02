import "server-only";

// =============================================================================
// CONTENT QUERIES (Load clean resource data for each page)
// =============================================================================
import { db } from "@/MainApp/server";
import {
  ResourceSchema,
  type LibraryResource,
} from "../../shared/types/content.types";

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

// Load recent editor snapshots so admins can review earlier versions.
export async function getResourceRevisions(contentId: string): Promise<Array<{ id: string; savedAt: string; savedBy: string; snapshot: Record<string, unknown> }>> {
  const rows = await db.getAll<unknown>("content_revisions").catch(() => []);
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;
    if (item.contentId !== contentId || typeof item.id !== "string" || !item.snapshot || typeof item.snapshot !== "object") return [];
    return [{ id: item.id, savedAt: typeof item.savedAt === "string" ? item.savedAt : "", savedBy: typeof item.savedBy === "string" ? item.savedBy : "Admin", snapshot: item.snapshot as Record<string, unknown> }];
  }).sort((a, b) => b.savedAt.localeCompare(a.savedAt)).slice(0, 10);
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
