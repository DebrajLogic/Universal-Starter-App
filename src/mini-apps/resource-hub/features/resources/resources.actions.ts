"use server";

import { revalidatePath } from "next/cache";
import { auth, db, storage } from "@/MainApp/server";
import {
  ResourceCreateSchema,
  ResourceUpdateSchema,
  ResourceStatusSchema,
  type ResourceRecord,
} from "../../shared/types/resource.types";

const RESOURCE_COLLECTION = "resource_hub_resources";
const STORAGE_SCOPE = "resource_hub";

async function requireOwner() {
  const user = await auth.getCurrentUser();
  if (!user) throw new Error("Sign in to use Resource Hub.");
  return user;
}

async function getOwnedResource(id: string, ownerId: string): Promise<ResourceRecord> {
  const resource = await db.getById<ResourceRecord>(RESOURCE_COLLECTION, id);
  if (!resource || resource.ownerId !== ownerId) {
    throw new Error("This resource is not available in your library.");
  }
  return resource;
}

function refreshResourceHub() {
  for (const route of ["", "/inbox", "/library", "/collections", "/notes", "/favorites", "/trash"]) {
    revalidatePath("/resource_hub" + route);
  }
}

// Save a new item only after its details and uploaded file ownership are checked.
export async function createResource(input: unknown): Promise<ResourceRecord> {
  const user = await requireOwner();
  const parsed = ResourceCreateSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message || "Check the resource details.");

  if (parsed.data.kind === "file" && (!parsed.data.fileId || !parsed.data.fileName)) {
    throw new Error("Upload a file before saving this resource.");
  }
  if (parsed.data.kind === "link" && !parsed.data.sourceUrl) {
    throw new Error("Add a web address before saving this link.");
  }
  if (parsed.data.kind === "note" && !parsed.data.body?.trim()) {
    throw new Error("Write something in your note before saving.");
  }

  const storedFile = parsed.data.kind === "file"
    ? await storage.getMetadata(STORAGE_SCOPE, user.id, parsed.data.fileId!)
    : null;
  if (parsed.data.kind === "file" && !storedFile) {
    throw new Error("The uploaded file could not be found.");
  }

  if (parsed.data.kind === "link") {
    const url = new URL(parsed.data.sourceUrl!);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Only web links that start with http or https are allowed.");
    }
  }

  let saved: ResourceRecord;
  try {
    saved = await db.insert(RESOURCE_COLLECTION, {
      ...parsed.data,
      ...(storedFile ? {
        fileId: storedFile.id,
        fileName: storedFile.fileName,
        mimeType: storedFile.mimeType,
        sizeBytes: storedFile.sizeBytes,
      } : {}),
      ownerId: user.id,
      status: "inbox",
      collectionIds: [],
      isFavorite: false,
      updatedAt: new Date().toISOString(),
    }) as ResourceRecord;
  } catch (error) {
    // Remove a new upload if its metadata could not be saved.
    if (storedFile) {
      await storage.delete(STORAGE_SCOPE, user.id, storedFile.id).catch(() => undefined);
    }
    throw error;
  }

  refreshResourceHub();
  return saved as ResourceRecord;
}

// Change details without replacing the original uploaded file.
export async function updateResource(id: string, input: unknown): Promise<ResourceRecord> {
  const user = await requireOwner();
  const resource = await getOwnedResource(id, user.id);
  const parsed = ResourceUpdateSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message || "Check the resource details.");

  if (resource.kind === "link" && parsed.data.sourceUrl) {
    const url = new URL(parsed.data.sourceUrl);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Only web links that start with http or https are allowed.");
    }
  }

  const saved = await db.update(RESOURCE_COLLECTION, id, {
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  });

  refreshResourceHub();
  return saved as ResourceRecord;
}

// Move an item between Inbox, Library, and Trash without losing its file.
export async function setResourceStatus(id: string, status: unknown): Promise<ResourceRecord> {
  const user = await requireOwner();
  await getOwnedResource(id, user.id);
  const parsed = ResourceStatusSchema.safeParse(status);
  if (!parsed.success) throw new Error("Choose a valid resource location.");

  const saved = await db.update(RESOURCE_COLLECTION, id, {
    status: parsed.data,
    updatedAt: new Date().toISOString(),
  });

  refreshResourceHub();
  return saved as ResourceRecord;
}

export async function toggleResourceFavorite(id: string): Promise<ResourceRecord> {
  const user = await requireOwner();
  const resource = await getOwnedResource(id, user.id);
  const saved = await db.update(RESOURCE_COLLECTION, id, {
    isFavorite: !resource.isFavorite,
    updatedAt: new Date().toISOString(),
  });

  refreshResourceHub();
  return saved as ResourceRecord;
}

// Only trashed items can be permanently removed.
export async function deleteResourcePermanently(id: string): Promise<void> {
  const user = await requireOwner();
  const resource = await getOwnedResource(id, user.id);
  if (resource.status !== "trash") {
    throw new Error("Move this item to Trash before deleting it forever.");
  }

  if (resource.fileId) await storage.delete(STORAGE_SCOPE, user.id, resource.fileId);
  await db.remove(RESOURCE_COLLECTION, id);
  refreshResourceHub();
}
