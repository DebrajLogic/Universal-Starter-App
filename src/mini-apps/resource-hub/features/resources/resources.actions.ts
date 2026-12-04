"use server";

// SA-RESOURCE-HUB-RESOURCE-ACTIONS
// Keep every save, move, and delete behind a signed-in owner check.
import { revalidatePath } from "next/cache";
import { auth, db, storage } from "@/MainApp/server";
import { ResourceCreateSchema, ResourceUpdateSchema } from "./resource.schema";
import type { ResourceRecord, ResourceStatus } from "./resource.types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) throw new Error("Sign in to manage your resources.");
  return user;
}

async function getOwnedResource(id: string, userId: string) {
  if (!id) throw new Error("Choose a resource first.");
  const resource = await db.getById<ResourceRecord>("resource_hub_resources", id);
  if (!resource || resource.userId !== userId) throw new Error("This resource is not available in your workspace.");
  return resource;
}

async function verifyCollectionOwner(collectionId: string | null | undefined, userId: string) {
  if (!collectionId) return;
  const collection = await db.getById<{ id: string; userId: string }>("resource_hub_collections", collectionId);
  if (!collection || collection.userId !== userId) throw new Error("That collection is not available.");
}

function refreshWorkspace() {
  revalidatePath("/resource_hub");
}

export async function createResource(input: unknown): Promise<ResourceRecord> {
  const user = await requireUser();
  const parsed = ResourceCreateSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the resource details.");
  await verifyCollectionOwner(parsed.data.collectionId, user.id);

  const saved = await db.insert<Omit<ResourceRecord, "id" | "created_at">>("resource_hub_resources", {
    userId: user.id,
    title: parsed.data.title,
    description: parsed.data.description,
    type: parsed.data.type,
    ...(parsed.data.url ? { url: parsed.data.url } : {}),
    ...(parsed.data.content ? { content: parsed.data.content } : {}),
    tags: parsed.data.tags,
    collectionId: parsed.data.collectionId ?? null,
    isFavorite: false,
    status: "inbox",
    updated_at: new Date().toISOString(),
  });

  refreshWorkspace();
  return saved;
}

export async function updateResource(id: string, input: unknown): Promise<ResourceRecord> {
  const user = await requireUser();
  const current = await getOwnedResource(id, user.id);
  const parsed = ResourceUpdateSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the resource details.");
  if (parsed.data.collectionId !== undefined) await verifyCollectionOwner(parsed.data.collectionId, user.id);

  const saved = await db.update<Partial<ResourceRecord>>("resource_hub_resources", id, {
    ...parsed.data,
    updated_at: new Date().toISOString(),
  });

  refreshWorkspace();
  return { ...current, ...saved };
}

export async function setResourceStatus(id: string, status: ResourceStatus): Promise<void> {
  const user = await requireUser();
  await getOwnedResource(id, user.id);
  await db.update("resource_hub_resources", id, { status, updated_at: new Date().toISOString() });
  refreshWorkspace();
}

export async function toggleResourceFavorite(id: string): Promise<boolean> {
  const user = await requireUser();
  const current = await getOwnedResource(id, user.id);
  const isFavorite = !current.isFavorite;
  await db.update("resource_hub_resources", id, { isFavorite, updated_at: new Date().toISOString() });
  refreshWorkspace();
  return isFavorite;
}

export async function permanentlyDeleteResource(id: string): Promise<void> {
  const user = await requireUser();
  const current = await getOwnedResource(id, user.id);
  if (current.status !== "trash") throw new Error("Move this resource to Trash before deleting it forever.");
  if (current.fileId) await storage.delete("resource_hub", user.id, current.fileId);
  await db.remove("resource_hub_resources", id);
  refreshWorkspace();
}