"use server";

// SA-RESOURCE-HUB-COLLECTION-ACTIONS
// Keep collections private and remove only the deleted membership from each item.
import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import { CollectionCreateSchema, CollectionUpdateSchema } from "./collection.schema";
import type { ResourceCollectionRecord, ResourceRecord } from "../resources/resource.types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to manage collections.");
  }
  return user;
}

function refreshWorkspace() {
  revalidatePath("/resource_hub");
}

export async function createCollection(input: unknown): Promise<ResourceCollectionRecord> {
  const user = await requireUser();
  const parsed = CollectionCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check the collection name.");
  }

  const rows = await db.getAll<ResourceCollectionRecord>("resource_hub_collections");
  const duplicate = rows.some((row) =>
    row.userId === user.id &&
    row.name.toLowerCase() === parsed.data.name.toLowerCase()
  );
  if (duplicate) throw new Error("You already have a collection with that name.");

  const saved = await db.insert<Omit<ResourceCollectionRecord, "id" | "created_at">>(
    "resource_hub_collections",
    {
      userId: user.id,
      name: parsed.data.name,
      description: parsed.data.description,
      updated_at: new Date().toISOString(),
    },
  );

  refreshWorkspace();
  return saved;
}

export async function updateCollection(
  id: string,
  input: unknown,
): Promise<ResourceCollectionRecord> {
  const user = await requireUser();
  const current = await db.getById<ResourceCollectionRecord>(
    "resource_hub_collections",
    id,
  );
  if (!current || current.userId !== user.id) {
    throw new Error("This collection is not available.");
  }

  const parsed = CollectionUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check the collection details.");
  }

  if (parsed.data.name) {
    const rows = await db.getAll<ResourceCollectionRecord>("resource_hub_collections");
    const duplicate = rows.some((row) =>
      row.userId === user.id &&
      row.id !== id &&
      row.name.toLowerCase() === parsed.data.name!.toLowerCase()
    );
    if (duplicate) throw new Error("You already have a collection with that name.");
  }

  const saved = await db.update<Partial<ResourceCollectionRecord>>(
    "resource_hub_collections",
    id,
    { ...parsed.data, updated_at: new Date().toISOString() },
  );
  refreshWorkspace();
  return { ...current, ...saved };
}

export async function deleteCollection(id: string): Promise<void> {
  const user = await requireUser();
  const current = await db.getById<ResourceCollectionRecord>(
    "resource_hub_collections",
    id,
  );
  if (!current || current.userId !== user.id) {
    throw new Error("This collection is not available.");
  }

  const resources = await db.getAll<ResourceRecord>("resource_hub_resources");
  const affected = resources.filter((item) =>
    item.userId === user.id &&
    (item.collectionIds ?? (item.collectionId ? [item.collectionId] : [])).includes(id)
  );

  await Promise.all(affected.map((resource) => {
    const remaining = (
      resource.collectionIds ??
      (resource.collectionId ? [resource.collectionId] : [])
    ).filter((collectionId) => collectionId !== id);

    return db.update("resource_hub_resources", resource.id, {
      collectionIds: remaining,
      collectionId: remaining[0] ?? null,
      updated_at: new Date().toISOString(),
    });
  }));

  await db.remove("resource_hub_collections", id);
  refreshWorkspace();
}
