// ============================================================================
// CONTENT LIBRARY — SERVER QUERIES
// Location: features/content/content.queries.ts
// Purpose: Read public and admin content through the MainApp server facade.
// ============================================================================

import "server-only";
import { db } from "@/MainApp/server";
import type { LibraryResource } from "./content.types";

export async function getLibraryContent(): Promise<LibraryResource[]> {
  const rows = await db.content.get<LibraryResource>();
  return rows.filter((item) => item.isPublished && !item.title.startsWith("__MAINAPP_DB_TEST__"));
}

export async function getAllLibraryContent(): Promise<LibraryResource[]> {
  return (await db.content.get<LibraryResource>()).filter((item) => !item.title.startsWith("__MAINAPP_DB_TEST__"));
}

export async function getLibraryResource(id: string): Promise<LibraryResource | null> {
  return db.content.getById<LibraryResource>(id);
}
