"use server";

import { revalidatePath } from "next/cache";
import { auth, db } from "@/MainApp/server";
import {
  CollectionCreateSchema,
  type ResourceCollectionRecord,
  type ResourceRecord,
} from "../../shared/types/resource.types";

const COLLECTIONS = "resource_hub_collections";
const RESOURCES = "resource_hub_resources";

async function requireOwner() {
  const user = await auth.getCurrentUser();
  if (!user) throw new Error("Sign in to manage collections.");
  return user;
}

export async function createCollection(input: unknown): Promise<ResourceCollectionRecord> {
  const user = await requireOwner();
  const parsed = CollectionCreateSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message || "Check the collection details.");

  const saved = await db.insert(COLLECTIONS, { ...parsed.data, ownerId: user.id });
  revalidatePath("/resource_hub/collections");
  return saved as ResourceCollectionRecord;
}

export async function setResourceCollection(
  resourceId: string,
  collectionId: string,
  shouldInclude: boolean,
): Promise<ResourceRecord> {
  const user = await requireOwner();
  const [resource, collection] = await Promise.all([
    db.getById<ResourceRecord>(RESOURCES, resourceId),
    db.getById<ResourceCollectionRecord>(COLLECTIONS, collectionId),
  ]);

  if (!resource || resource.ownerId !== user.id) throw new Error("Resource not found.");
  if (!collection || collection.ownerId !== user.id) throw new Error("Collection not found.");

  const nextIds = shouldInclude
    ? Array.from(new Set([...resource.collectionIds, collectionId]))
    : resource.collectionIds.filter((id) => id !== collectionId);

  const saved = await db.update(RESOURCES, resourceId, {
    collectionIds: nextIds,
    updatedAt: new Date().toISOString(),
  });
  revalidatePath("/resource_hub/collections");
  return saved as ResourceRecord;
}

export async function deleteCollection(id: string): Promise<void> {
  const user = await requireOwner();
  const collection = await db.getById<ResourceCollectionRecord>(COLLECTIONS, id);
  if (!collection || collection.ownerId !== user.id) throw new Error("Collection not found.");

  const resources = await db.getAll<ResourceRecord>(RESOURCES);
  const ownedResources = resources.filter((item) =>
    item.ownerId === user.id && item.collectionIds.includes(id)
  );

  await Promise.all(ownedResources.map((item) =>
    db.update(RESOURCES, item.id, {
      collectionIds: item.collectionIds.filter((collectionId) => collectionId !== id),
      updatedAt: new Date().toISOString(),
    })
  ));
  await db.remove(COLLECTIONS, id);
  revalidatePath("/resource_hub/collections");
}
