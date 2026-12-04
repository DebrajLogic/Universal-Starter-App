"use server";

// SA-RESOURCE-HUB-UNIVERSAL-RESOURCE-ACTIONS
// Keep captures private, preserve their first draft, and support many contexts.
import { revalidatePath } from "next/cache";
import { auth, db, storage } from "@/MainApp/server";
import { ResourceCreateSchema, ResourceUpdateSchema } from "./resource.schema";
import type { ResourceRecord, ResourceStatus } from "./resource.types";
import type { IntakeSessionRecord } from "../intake/intake-session.types";

async function requireUser() {
  const user = await auth.getCurrentUser();
  if (!user || !auth.hasAccess(user.role, "user")) {
    throw new Error("Sign in to manage your resources.");
  }
  return user;
}

async function getOwnedResource(id: string, userId: string) {
  if (!id) throw new Error("Choose a resource first.");
  const resource = await db.getById<ResourceRecord>("resource_hub_resources", id);
  if (!resource || resource.userId !== userId) {
    throw new Error("This resource is not available in your workspace.");
  }
  return resource;
}

function normalizeCollectionIds(
  collectionIds?: string[],
  legacyCollectionId?: string | null,
) {
  const ids = collectionIds ?? (legacyCollectionId ? [legacyCollectionId] : []);
  return [...new Set(ids)].filter(Boolean).slice(0, 50);
}

async function verifyCollectionOwners(ids: string[], userId: string) {
  if (!ids.length) return;
  const rows = await Promise.all(ids.map((id) =>
    db.getById<{ id: string; userId: string }>("resource_hub_collections", id)
  ));
  if (rows.some((row) => !row || row.userId !== userId)) {
    throw new Error("One of those collections is not available.");
  }
}

function refreshWorkspace() {
  revalidatePath("/resource_hub");
}

export async function createResource(input: unknown): Promise<ResourceRecord> {
  const user = await requireUser();
  const parsed = ResourceCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check the resource details.");
  }

  if (parsed.data.sourceSessionId) {
    const session = await db.getById<IntakeSessionRecord>(
      "resource_hub_intake_sessions",
      parsed.data.sourceSessionId,
    );
    if (!session || session.userId !== user.id) {
      throw new Error("That intake session is not available.");
    }
  }

  if (parsed.data.derivedFromId) {
    const source = await getOwnedResource(parsed.data.derivedFromId, user.id);
    if (source.status === "trash") {
      throw new Error("Restore the original capture before splitting it.");
    }
  }

  const collectionIds = normalizeCollectionIds(
    parsed.data.collectionIds,
    parsed.data.collectionId,
  );
  await verifyCollectionOwners(collectionIds, user.id);

  const saved = await db.insert<Omit<ResourceRecord, "id" | "created_at">>(
    "resource_hub_resources",
    {
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      type: parsed.data.type,
      ...(parsed.data.url ? { url: parsed.data.url } : {}),
      ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
      ...(parsed.data.document ? { document: parsed.data.document, originalDocument: parsed.data.document } : {}),
      ...(parsed.data.codeLanguage ? { codeLanguage: parsed.data.codeLanguage } : {}),
      ...(parsed.data.taskStatus ? { taskStatus: parsed.data.taskStatus } : {}),
      ...(parsed.data.dueAt ? { dueAt: parsed.data.dueAt } : {}),
      ...(parsed.data.sourceTitle ? { sourceTitle: parsed.data.sourceTitle } : {}),
      ...(parsed.data.sourceUrl ? { sourceUrl: parsed.data.sourceUrl } : {}),
      ...(parsed.data.derivedFromId ? { derivedFromId: parsed.data.derivedFromId } : {}),
      ...(parsed.data.sourceSessionId ? { sourceSessionId: parsed.data.sourceSessionId } : {}),
      ...(parsed.data.sourceBlockId ? { sourceBlockId: parsed.data.sourceBlockId } : {}),
      ...(parsed.data.content !== undefined
        ? { originalContent: parsed.data.content }
        : {}),
      tags: parsed.data.tags,
      collectionId: collectionIds[0] ?? null,
      collectionIds,
      isFavorite: false,
      status: "inbox",
      updated_at: new Date().toISOString(),
    },
  );

  refreshWorkspace();
  return saved;
}

export async function updateResource(
  id: string,
  input: unknown,
): Promise<ResourceRecord> {
  const user = await requireUser();
  const current = await getOwnedResource(id, user.id);
  const parsed = ResourceUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check the resource details.");
  }

  const hasCollectionChange =
    parsed.data.collectionIds !== undefined ||
    parsed.data.collectionId !== undefined;
  const collectionIds = normalizeCollectionIds(
    parsed.data.collectionIds,
    parsed.data.collectionId,
  );
  if (hasCollectionChange) await verifyCollectionOwners(collectionIds, user.id);

  const { collectionId: _legacyId, collectionIds: _ids, ...safePatch } = parsed.data;
  const patch: Partial<ResourceRecord> = {
    ...safePatch,
    updated_at: new Date().toISOString(),
  };

  if (hasCollectionChange) {
    patch.collectionIds = collectionIds;
    patch.collectionId = collectionIds[0] ?? null;
  }

  // Existing notes gain an original snapshot the first time someone edits them.
  if (
    parsed.data.content !== undefined &&
    current.originalContent === undefined
  ) {
    patch.originalContent = current.content ?? "";
    if (current.document) patch.originalDocument = current.document;
  }

  const saved = await db.update<Partial<ResourceRecord>>(
    "resource_hub_resources",
    id,
    patch,
  );

  refreshWorkspace();
  return { ...current, ...saved };
}

export async function setResourceStatus(
  id: string,
  status: ResourceStatus,
): Promise<void> {
  const user = await requireUser();
  await getOwnedResource(id, user.id);
  await db.update("resource_hub_resources", id, {
    status,
    updated_at: new Date().toISOString(),
  });
  refreshWorkspace();
}

export async function toggleResourceFavorite(id: string): Promise<boolean> {
  const user = await requireUser();
  const current = await getOwnedResource(id, user.id);
  const isFavorite = !current.isFavorite;
  await db.update("resource_hub_resources", id, {
    isFavorite,
    updated_at: new Date().toISOString(),
  });
  refreshWorkspace();
  return isFavorite;
}

export async function permanentlyDeleteResource(id: string): Promise<void> {
  const user = await requireUser();
  const current = await getOwnedResource(id, user.id);
  if (current.status !== "trash") {
    throw new Error("Move this resource to Trash before deleting it forever.");
  }
  if (current.fileId) await storage.delete("resource_hub", user.id, current.fileId);
  await db.remove("resource_hub_resources", id);
  refreshWorkspace();
}
