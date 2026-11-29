"use server";

// ============================================================================
// CONTENT LIBRARY — CONTENT SERVER ACTIONS
// Location: features/content/content.actions.ts
// Purpose: Validate access, write resources, and refresh library routes.
// ============================================================================

import { revalidatePath } from "next/cache";
import { auth, db, services } from "@/MainApp/server";
import type { LibraryResource, ResourceType } from "./content.types";

const TYPES: ResourceType[] = ["article", "link", "video", "note", "file"];

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) throw new Error("Sign in to manage library resources.");
  return user;
}

export async function createLibraryResource(input: {
  title: string;
  description?: string;
  type: ResourceType;
  url?: string;
  tags?: string[];
  isPublished?: boolean;
}) {
  const user = await requireUser();
  const title = input.title.trim();
  if (!title || title.length > 160) throw new Error("Title must be between 1 and 160 characters.");
  if (!TYPES.includes(input.type)) throw new Error("Choose a valid resource type.");
  const tags = (input.tags ?? []).map((tag) => tag.trim()).filter(Boolean).slice(0, 20);
  const record = await db.content.create<LibraryResource>({
    title,
    description: input.description?.trim().slice(0, 2000),
    type: input.type,
    url: input.url?.trim(),
    tags,
    categoryId: undefined,
    isPublished: Boolean(input.isPublished) && services.access.hasAccess(user.role, "admin"),
    createdBy: user.id,
  });
  revalidatePath("/content-library");
  revalidatePath("/content_library");
  return record;
}

export async function updateLibraryResource(id: string, input: Partial<LibraryResource>) {
  const user = await requireUser();
  const existing = await db.content.getById<LibraryResource>(id);
  if (!existing) throw new Error("Resource not found.");
  if (existing.createdBy !== user.id && !auth.hasAccess(user.role, "admin")) throw new Error("You cannot edit this resource.");
  if (input.type && !TYPES.includes(input.type)) throw new Error("Choose a valid resource type.");
  const updated = await db.content.update<Partial<LibraryResource>>(id, {
    ...input,
    title: input.title?.trim(),
    isPublished: input.isPublished === undefined ? existing.isPublished : Boolean(input.isPublished) && services.access.hasAccess(user.role, "admin"),
  });
  revalidatePath("/content-library");
  revalidatePath("/content_library");
  return updated;
}

export async function deleteLibraryResource(id: string) {
  const user = await requireUser();
  const existing = await db.content.getById<LibraryResource>(id);
  if (!existing) return;
  if (existing.createdBy !== user.id && !auth.hasAccess(user.role, "admin")) throw new Error("You cannot delete this resource.");
  await db.content.delete(id);
  await services.notifications.getForUser(user.id).catch(() => undefined);
  revalidatePath("/content-library");
  revalidatePath("/content_library");
}
